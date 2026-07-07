import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { generateLastWillDocument } from "@/lib/generation/lastWill";
import { generateDurablePoaDocument } from "@/lib/generation/durablePoa";
import { generateHipaaDocument } from "@/lib/generation/hipaa";
import { generateHealthcarePoaDocument } from "@/lib/generation/healthcarePoa";
import { generateAdvanceDirectiveDocument } from "@/lib/generation/advanceDirective";
import { generateTrustBundleDocuments } from "@/lib/generation/trustBundle";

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

      const { data: plan } = await supabase
        .from("plans")
        .select("id, plan_type, user_id")
        .eq("id", planId)
        .single();

      // Regenerate this plan's documents with isDraft: false — same
      // data-gathering/PDF-build code as the free preview (see
      // lib/generation/*.ts), just without the "DRAFT" watermark. This is
      // what actually delivers on WILLS_REQUIREMENTS.md §13's "pay once to
      // unlock the final, watermark-free documents."
      if (plan) {
        const genArgs = { planId, userId: plan.user_id, isDraft: false };
        if (plan.plan_type === "trusts_bundle") {
          await generateTrustBundleDocuments(supabase, genArgs);
        } else {
          await generateLastWillDocument(supabase, genArgs);
          await generateDurablePoaDocument(supabase, genArgs);
          await generateHipaaDocument(supabase, genArgs);
          await generateHealthcarePoaDocument(supabase, genArgs);
          await generateAdvanceDirectiveDocument(supabase, genArgs);
        }
      }

      await supabase.from("plans").update({ status: "finalized" }).eq("id", planId);
    }
  }

  return NextResponse.json({ received: true });
}
