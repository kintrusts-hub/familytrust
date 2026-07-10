import "server-only";
import type { createServiceRoleClient } from "@/lib/supabase/server";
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
// api/stripe/checkout's partner-plan detection) — and also from the
// partner-credit redemption branch of that same route, since a redeemed
// credit finalizes a plan exactly the same way a Stripe payment does.
export async function finalizePlan(supabase: ServiceClient, planId: string) {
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
