"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { markDocumentStale } from "@/lib/documentStatus";

export type ActionState = { success: boolean } | null;

export type SpecialProvisionsAnswer = {
  petCaretakerName?: string;
  petCareInstructions?: string;
  includeNoContestClause?: boolean;
  includeDigitalAssetsClause?: boolean;
  disinheritedNames?: string;
};

// Same "own intake_responses key" pattern as wizard/household's "family"
// answer — these are all optional, freeform provisions with no other role
// in the document model, so a JSON blob avoids a migration.
export async function saveSpecialProvisions(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const answer: SpecialProvisionsAnswer = {
    petCaretakerName: String(formData.get("pet_caretaker_name") || "").trim() || undefined,
    petCareInstructions: String(formData.get("pet_care_instructions") || "").trim() || undefined,
    includeNoContestClause: formData.get("include_no_contest") === "on",
    includeDigitalAssetsClause: formData.get("include_digital_assets") === "on",
    disinheritedNames: String(formData.get("disinherited_names") || "").trim() || undefined,
  };

  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "special_provisions", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/special-provisions");
  return { success: true };
}
