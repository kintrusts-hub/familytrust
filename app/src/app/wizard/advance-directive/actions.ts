"use server";

import { randomBytes, createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { buildAdvanceDirectivePdf } from "@/lib/templates/advanceDirectivePdf";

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

  revalidatePath("/wizard/advance-directive");
  return { success: true };
}

export async function generateAdvanceDirectiveDraft(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("id, state_of_execution")
    .eq("id", planId)
    .single();
  if (planError || !plan) throw new Error(planError?.message ?? "Plan not found");

  const { data: document, error: documentError } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "advance_directive")
    .single();
  if (documentError || !document) throw new Error(documentError?.message ?? "Document not found");

  const { data: testatorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "testator")
    .maybeSingle();
  const testator = (testatorResponse?.answer as { fullName?: string; address?: string }) ?? {};

  const { data: preferencesResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "advance_directive")
    .maybeSingle();
  const preferences = (preferencesResponse?.answer as AdvanceDirectiveAnswer) ?? {};

  const lifeSustainingStatement =
    preferences.lifeSustaining === "provide"
      ? "I direct that life-sustaining treatment be provided to sustain my life, regardless of my " +
        "condition, for as long as possible in accordance with reasonable medical standards."
      : preferences.lifeSustaining === "agent_decides"
        ? "I direct that this decision be left to my health care agent, applying their best judgment " +
          "as to my wishes."
        : preferences.lifeSustaining === "withhold"
          ? "If I have an incurable and irreversible condition that my attending physician has " +
            "determined is a terminal condition, or if I am in a state of permanent unconsciousness, " +
            "and the application of life-sustaining treatment would only prolong the dying process, I " +
            "direct that such treatment be withheld or withdrawn, and that I be permitted to die " +
            "naturally with only the administration of medication or the performance of any medical " +
            "procedure necessary to provide comfort or alleviate pain."
          : "[Preference not yet provided]";

  const artificialNutritionStatement =
    preferences.artificialNutrition === "provide"
      ? "I direct that artificial nutrition and hydration be provided to me even if other " +
        "life-sustaining treatment is withheld or withdrawn."
      : preferences.artificialNutrition === "agent_decides"
        ? "I direct that the decision regarding artificial nutrition and hydration be left to my " +
          "health care agent, applying their best judgment as to my wishes."
        : preferences.artificialNutrition === "withhold"
          ? "I direct that artificial nutrition and hydration be withheld or withdrawn under the same " +
            "circumstances described in Article I."
          : "[Preference not yet provided]";

  const organDonationStatement =
    preferences.organDonation === "no"
      ? "Upon my death, I do not wish to donate my organs, tissues, or eyes."
      : preferences.organDonation === "agent_decides"
        ? "I direct that the decision regarding organ and tissue donation be made by my health care " +
          "agent or next of kin."
        : preferences.organDonation === "yes"
          ? "Upon my death, I wish to donate any needed organs, tissues, or eyes for the purpose of " +
            "transplantation, therapy, research, or education."
          : "[Preference not yet provided]";

  const documentCode = `ADV-${randomBytes(4).toString("hex")}`;
  const pdfBuffer = await buildAdvanceDirectivePdf({
    data: {
      principalName: testator.fullName || "[Not yet provided]",
      principalAddress: testator.address || "[Not yet provided]",
      stateOfExecution: plan.state_of_execution,
      lifeSustainingStatement,
      artificialNutritionStatement,
      organDonationStatement,
    },
    documentCode,
    isDraft: true,
  });
  const pdfHash = createHash("sha256").update(pdfBuffer).digest("hex");
  const storageKey = `${user.id}/${document.id}/${documentCode}.pdf`;

  const { error: uploadError } = await supabase.storage
    .from("documents")
    .upload(storageKey, pdfBuffer, { contentType: "application/pdf", upsert: true });
  if (uploadError) throw new Error(uploadError.message);

  const { count } = await supabase
    .from("document_versions")
    .select("id", { count: "exact", head: true })
    .eq("document_id", document.id);

  const { error: versionError } = await supabase.from("document_versions").insert({
    document_id: document.id,
    version_number: (count ?? 0) + 1,
    status: "draft",
    pdf_storage_key: storageKey,
    pdf_hash: pdfHash,
    answer_snapshot: { testator, preferences },
    document_code: documentCode,
  });
  if (versionError) throw new Error(versionError.message);

  await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);

  revalidatePath("/wizard/advance-directive");
  revalidatePath("/dashboard");
  return { success: true };
}
