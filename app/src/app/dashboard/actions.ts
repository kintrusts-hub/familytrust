"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { isStateAvailable } from "@/lib/availableStates";

export type ActionState = { success: boolean } | null;

// Every self-serve signup already gets a household of one at signup time
// (0007_auto_household_on_signup.sql), so this almost always finds a row —
// stamping it onto the new plan is what lets a linked spouse's matching
// plan be detected later for couple pricing (see api/stripe/checkout).
async function getHouseholdId(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  userId: string
): Promise<string | null> {
  const { data } = await supabase
    .from("household_members")
    .select("household_id")
    .eq("user_id", userId)
    .maybeSingle();
  return data?.household_id ?? null;
}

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
  if (!(await isStateAvailable(supabase, "wills_bundle", stateOfExecution))) {
    throw new Error(`The Wills bundle isn't available in ${stateOfExecution} yet.`);
  }
  const householdId = await getHouseholdId(supabase, user.id);

  const { data: plan, error } = await supabase
    .from("plans")
    .insert({
      user_id: user.id,
      household_id: householdId,
      plan_type: "wills_bundle",
      state_of_execution: stateOfExecution,
    })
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
// pour-over will, a Certificate of Trust, and a Bill of Transfer (folded
// together via lib/generation/trustBundle.ts), plus the same incapacity/
// healthcare documents the Wills bundle offers (Durable POA, Healthcare
// POA, Advance Directive, HIPAA Authorization) generated independently via
// their own single-page wizards — all eight document rows are created
// together here so every card appears on the dashboard from the start.
const TRUST_V1_DOCUMENT_TYPES = [
  "rlt",
  "pour_over_will",
  "certificate_of_trust",
  "personal_property_assignment",
  "durable_poa",
  "healthcare_poa",
  "advance_directive",
  "hipaa_authorization",
] as const;

export async function startTrustPlan(formData: FormData) {
  const { user, supabase } = await verifySession();
  const stateOfExecution = String(formData.get("state") || "IL").toUpperCase();
  if (!(await isStateAvailable(supabase, "trusts_bundle", stateOfExecution))) {
    throw new Error(`The Trusts bundle isn't available in ${stateOfExecution} yet.`);
  }
  const trustStructure = formData.get("trust_structure") === "joint" ? "joint" : "individual";
  const householdId = await getHouseholdId(supabase, user.id);

  const { data: plan, error } = await supabase
    .from("plans")
    .insert({
      user_id: user.id,
      household_id: householdId,
      plan_type: "trusts_bundle",
      state_of_execution: stateOfExecution,
      trust_structure: trustStructure,
    })
    .select()
    .single();

  if (error || !plan) {
    throw new Error(error?.message ?? "Could not create plan");
  }

  // A joint trust still gets only one rlt/certificate/bill-of-transfer, but
  // each spouse needs their own separate pour-over will — a will can't be
  // joint (see WILLS_REQUIREMENTS.md §11) — so it gets a second
  // pour_over_will row instead of the usual one.
  const documentTypes: { document_type: string; grantor_slot?: "grantor_1" | "grantor_2" }[] =
    trustStructure === "joint"
      ? [
          ...TRUST_V1_DOCUMENT_TYPES.filter((t) => t !== "pour_over_will").map((document_type) => ({
            document_type,
          })),
          { document_type: "pour_over_will", grantor_slot: "grantor_1" },
          { document_type: "pour_over_will", grantor_slot: "grantor_2" },
        ]
      : TRUST_V1_DOCUMENT_TYPES.map((document_type) => ({ document_type }));

  const { error: docsError } = await supabase
    .from("documents")
    .insert(documentTypes.map((d) => ({ plan_id: plan.id, ...d })));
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
