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

export type CoGrantorAnswer = {
  fullName?: string;
  address?: string;
};

// Same normalized-answer pattern as wizard/household's "testator". For a
// joint trust (plans.trust_structure === "joint"), a second grantor is
// captured under the sibling "co_grantor" key — see TRUSTS_REQUIREMENTS.md
// §6. For an individual trust this second write never happens.
export async function saveGrantor(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const { data: plan } = await supabase
    .from("plans")
    .select("trust_structure")
    .eq("id", planId)
    .maybeSingle();
  const isJoint = plan?.trust_structure === "joint";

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

  if (isJoint) {
    const coAnswer: CoGrantorAnswer = {
      fullName: String(formData.get("co_full_name") || ""),
      address: String(formData.get("co_address") || ""),
    };
    const { error: coError } = await supabase
      .from("intake_responses")
      .upsert(
        { plan_id: planId, question_key: "co_grantor", answer: coAnswer },
        { onConflict: "plan_id,question_key" }
      );
    if (coError) throw new Error(coError.message);
  }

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
