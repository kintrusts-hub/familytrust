import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";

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
      await supabase
        .from("orders")
        .update({ status: "paid", paid_at: new Date().toISOString() })
        .eq("id", orderId);
      // NOTE: this only flips plan status. Regenerating the final,
      // watermark-free document_versions row (isDraft: false) still needs to
      // happen here once the full questionnaire (executor/guardian/
      // beneficiary steps) exists — placeholder for now, tracked as a
      // follow-on to this vertical slice.
      await supabase.from("plans").update({ status: "finalized" }).eq("id", planId);
    }
  }

  return NextResponse.json({ received: true });
}
