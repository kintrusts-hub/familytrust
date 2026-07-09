"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { generateAdvanceDirectiveDocument } from "@/lib/generation/advanceDirective";
import { isPlanFinalized } from "@/lib/planStatus";
import { markDocumentStale } from "@/lib/documentStatus";

export type ActionState = { success: boolean } | null;

export type AdvanceDirectiveAnswer = {
  lifeSustaining?: "withhold" | "provide" | "agent_decides";
  artificialNutrition?: "withhold" | "provide" | "agent_decides";
  organDonation?: "yes" | "no" | "agent_decides";
};

// A single preferences form, unlike executor/guardian/agent steps — there's
// no party to name here, just the principal's own treatment choices, stored
// under their own "advance_directive" intake_responses key (same pattern as
// "family"/"poa").
export async function savePreferences(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const answer: AdvanceDirectiveAnswer = {
    lifeSustaining: (formData.get("life_sustaining") as AdvanceDirectiveAnswer["lifeSustaining"]) || undefined,
    artificialNutrition:
      (formData.get("artificial_nutrition") as AdvanceDirectiveAnswer["artificialNutrition"]) || undefined,
    organDonation: (formData.get("organ_donation") as AdvanceDirectiveAnswer["organDonation"]) || undefined,
  };

  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "advance_directive", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);
  await markDocumentStale(supabase, planId, "advance_directive");

  revalidatePath("/wizard/advance-directive");
  return { success: true };
}

export async function generateAdvanceDirectiveDraft(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const isDraft = !(await isPlanFinalized(supabase, planId));
  await generateAdvanceDirectiveDocument(supabase, { planId, userId: user.id, isDraft });

  revalidatePath("/wizard/advance-directive");
  revalidatePath("/dashboard");
  return { success: true };
}
