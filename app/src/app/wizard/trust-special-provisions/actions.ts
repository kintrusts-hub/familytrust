"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { markDocumentStale, TRUST_BUNDLE_DOCUMENT_TYPES } from "@/lib/documentStatus";

export type ActionState = { success: boolean } | null;

export type TrustSpecialProvisionsAnswer = {
  distributionStyle?: "outright" | "staggered" | "hems" | "discretionary";
  includeSpendthriftClause?: boolean;
  includeNoContestClause?: boolean;
};

// Same "own intake_responses key" pattern as wizard/special-provisions —
// distribution style plus two opt-in clauses, all freeform to this
// document with no other role in the system.
export async function saveTrustSpecialProvisions(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const answer: TrustSpecialProvisionsAnswer = {
    distributionStyle:
      (formData.get("distribution_style") as TrustSpecialProvisionsAnswer["distributionStyle"]) ||
      "outright",
    includeSpendthriftClause: formData.get("include_spendthrift") === "on",
    includeNoContestClause: formData.get("include_no_contest") === "on",
  };

  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "trust_special_provisions", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);
  await markDocumentStale(supabase, planId, TRUST_BUNDLE_DOCUMENT_TYPES);

  revalidatePath("/wizard/trust-special-provisions");
  return { success: true };
}
