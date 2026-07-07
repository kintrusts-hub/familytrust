"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";

export type ActionState = { success: boolean } | null;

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

// TRUSTS_REQUIREMENTS.md §4: v1 = Revocable Living Trust bundled with its
// pour-over will and a Certificate of Trust — never sold/generated
// separately, so all three document rows are created together here exactly
// like the wills bundle's five.
const TRUST_V1_DOCUMENT_TYPES = ["rlt", "pour_over_will", "certificate_of_trust"] as const;

export async function startTrustPlan(formData: FormData) {
  const { user, supabase } = await verifySession();
  const stateOfExecution = String(formData.get("state") || "IL").toUpperCase();

  const { data: plan, error } = await supabase
    .from("plans")
    .insert({ user_id: user.id, plan_type: "trusts_bundle", state_of_execution: stateOfExecution })
    .select()
    .single();

  if (error || !plan) {
    throw new Error(error?.message ?? "Could not create plan");
  }

  const { error: docsError } = await supabase.from("documents").insert(
    TRUST_V1_DOCUMENT_TYPES.map((document_type) => ({ plan_id: plan.id, document_type }))
  );
  if (docsError) throw new Error(docsError.message);

  redirect(`/wizard/trust-grantor?plan=${plan.id}`);
}

type PlanWithStorageKeys = {
  id: string;
  documents: { document_versions: { pdf_storage_key: string | null }[] }[] | null;
};

// Deletes a single plan immediately (no grace period — unlike account
// deletion, this is a smaller-stakes, fully user-directed action on their
// own data). Storage objects aren't relational, so cascading foreign keys
// on plans/documents/document_versions never reach the actual PDF files —
// those have to be removed explicitly, before the DB rows disappear along
// with the storage_key values that name them.
export async function deletePlan(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const { data } = await supabase
    .from("plans")
    .select("id, documents(document_versions(pdf_storage_key))")
    .eq("id", planId)
    .eq("user_id", user.id)
    .maybeSingle();
  const plan = data as unknown as PlanWithStorageKeys | null;
  if (!plan) throw new Error("Plan not found");

  const storageKeys = (plan.documents ?? [])
    .flatMap((d) => d.document_versions ?? [])
    .map((v) => v.pdf_storage_key)
    .filter((key): key is string => Boolean(key));

  if (storageKeys.length) {
    const { error: removeError } = await supabase.storage.from("documents").remove(storageKeys);
    if (removeError) throw new Error(removeError.message);
  }

  const { error } = await supabase.from("plans").delete().eq("id", planId).eq("user_id", user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/dashboard");
  return { success: true };
}
