import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { finalizePlan } from "@/lib/finalizePlan";
import { recordReferralCommission } from "@/lib/referralCommissions";
import { recordDirectorOverrideCommissions } from "@/lib/directorCommissions";

// No user session exists in a webhook request, so this uses the service-role
// client (bypasses RLS) rather than verifySession()/the cookie-bound client.
export async function POST(request: Request) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json({ error: "Missing signature or webhook secret" }, { status: 400 });
  }

  let event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, webhookSecret);
  } catch (err) {
    return NextResponse.json({ error: `Signature verification failed: ${err}` }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const orderId = session.metadata?.order_id;
    const planId = session.metadata?.plan_id;
    if (orderId && planId) {
      const supabase = createServiceRoleClient();
      const { data: order } = await supabase
        .from("orders")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("id", orderId)
        .select("partner_plan_id, user_id, plan_id, bundle_type, amount_cents")
        .single();

      // A couple order covers two plans (see api/stripe/checkout's
      // partner-plan detection) — both get regenerated watermark-free and
      // finalized from a single payment.
      await finalizePlan(supabase, planId);
      if (order?.partner_plan_id) {
        await finalizePlan(supabase, order.partner_plan_id);
      }

      // Referral commission is keyed off whoever actually paid (order.user_id),
      // not the couple-pricing partner_plan_id — one order, one commission event.
      // recordReferralCommission hands back the referring partner's id so the
      // director override(s) above them can be paid off this same order,
      // without a second profile lookup.
      if (order) {
        const referredByPartnerId = await recordReferralCommission(supabase, {
          id: orderId,
          user_id: order.user_id,
          plan_id: order.plan_id,
          bundle_type: order.bundle_type,
          amount_cents: order.amount_cents,
        });
        if (referredByPartnerId) {
          await recordDirectorOverrideCommissions(
            supabase,
            { id: orderId, bundle_type: order.bundle_type, amount_cents: order.amount_cents },
            referredByPartnerId
          );
        }
      }
    }
  }

  return NextResponse.json({ received: true });
}
