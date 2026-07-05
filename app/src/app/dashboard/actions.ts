"use server";

import { redirect } from "next/navigation";
import { verifySession } from "@/lib/dal";

const V1_DOCUMENT_TYPES = [
  "last_will",
  "durable_poa",
  "healthcare_poa",
  "advance_directive",
  "hipaa_authorization",
] as const;

// Mirrors WILLS_REQUIREMENTS.md §4: default to the full bundle. The §4
// opt-out step (deselecting documents) isn't built in this first slice —
// every document row starts `included = true`.
export async function startPlan(formData: FormData) {
  const { user, supabase } = await verifySession();
  const stateOfExecution = String(formData.get("state") || "IL").toUpperCase();

  const { data: plan, error } = await supabase
    .from("plans")
    .insert({ user_id: user.id, plan_type: "wills_bundle", state_of_execution: stateOfExecution })
    .select()
    .single();

  if (error || !plan) {
    throw new Error(error?.message ?? "Could not create plan");
  }

  const { error: docsError } = await supabase.from("documents").insert(
    V1_DOCUMENT_TYPES.map((document_type) => ({ plan_id: plan.id, document_type }))
  );
  if (docsError) throw new Error(docsError.message);

  redirect(`/wizard/household?plan=${plan.id}`);
}
