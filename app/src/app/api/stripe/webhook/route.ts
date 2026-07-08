import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { generateLastWillDocument } from "@/lib/generation/lastWill";
import { generateDurablePoaDocument } from "@/lib/generation/durablePoa";
import { generateHipaaDocument } from "@/lib/generation/hipaa";
import { generateHealthcarePoaDocument } from "@/lib/generation/healthcarePoa";
import { generateAdvanceDirectiveDocument } from "@/lib/generation/advanceDirective";
import { generateTrustBundleDocuments } from "@/lib/generation/trustBundle";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

// Regenerates one plan's documents with isDraft: false (same data-gathering/
// PDF-build code as the free preview, see lib/generation/*.ts, just without
// the "DRAFT" watermark) and marks it finalized. Called once per plan a paid
// order covers — one plan normally, two for a couple order (see
// api/stripe/checkout's partner-plan detection).
async function finalizePlan(supabase: ServiceClient, planId: string) {
  const { data: plan } = await supabase
    .from("plans")
    .select("id, plan_type, user_id")
    .eq("id", planId)
    .single();
  if (!plan) return;

  const genArgs = { planId, userId: plan.user_id, isDraft: false };
  if (plan.plan_type === "trusts_bundle") {
    await generateTrustBundleDocuments(supabase, genArgs);
    await generateDurablePoaDocument(supabase, genArgs);
    await generateHipaaDocument(supabase, genArgs);
    await generateHealthcarePoaDocument(supabase, genArgs);
    await generateAdvanceDirectiveDocument(supabase, genArgs);
  } else {
    await generateLastWillDocument(supabase, genArgs);
    await generateDurablePoaDocument(supabase, genArgs);
    await generateHipaaDocument(supabase, genArgs);
    await generateHealthcarePoaDocument(supabase, genArgs);
    await generateAdvanceDirectiveDocument(supabase, genArgs);
  }

  await supabase.from("plans").update({ status: "finalized" }).eq("id", planId);
}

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
        .select("partner_plan_id")
        .single();

      // A couple order covers two plans (see api/stripe/checkout's
      // partner-plan detection) — both get regenerated watermark-free and
      // finalized from a single payment.
      await finalizePlan(supabase, planId);
      if (order?.partner_plan_id) {
        await finalizePlan(supabase, order.partner_plan_id);
      }
    }
  }

  return NextResponse.json({ received: true });
}
