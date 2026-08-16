"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { isPlanFinalized } from "@/lib/planStatus";
import { markDocumentStale, TRUST_BUNDLE_DOCUMENT_TYPES } from "@/lib/documentStatus";
import { isStateAvailable } from "@/lib/availableStates";

export type ActionState = { success: boolean; error?: string } | null;

export type GrantorAnswer = {
  fullName?: string;
  address?: string;
  trustName?: string;
};

// Same normalized-answer pattern as wizard/household's "testator" — a v1
// trust supports a single grantor (individual trust); joint trusts
// (TRUSTS_REQUIREMENTS.md §6) are a follow-on, not built here.
export async function saveGrantor(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const answer: GrantorAnswer = {
    fullName: String(formData.get("full_name") || ""),
    address: String(formData.get("address") || ""),
    trustName: String(formData.get("trust_name") || ""),
  };
  const stateOfExecution = String(formData.get("state_of_execution") || "")
    .trim()
    .toUpperCase();
  if (!(await isStateAvailable(supabase, "trusts_bundle", stateOfExecution))) {
    return { success: false, error: `The Trusts bundle isn't available in ${stateOfExecution} yet.` };
  }

  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "grantor", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);

  // See wizard/household/actions.ts's saveHousehold for why this doesn't
  // unconditionally set status: "in_progress" — that would silently
  // un-finalize an already-paid plan.
  const alreadyFinalized = await isPlanFinalized(supabase, planId);
  const { error: planError } = await supabase
    .from("plans")
    .update(
      alreadyFinalized
        ? { state_of_execution: stateOfExecution }
        : { status: "in_progress", state_of_execution: stateOfExecution }
    )
    .eq("id", planId);
  if (planError) throw new Error(planError.message);
  await markDocumentStale(supabase, planId, TRUST_BUNDLE_DOCUMENT_TYPES);

  revalidatePath("/wizard/trust-grantor");
  revalidatePath("/dashboard");
  return { success: true };
}
