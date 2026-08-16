"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { generateLastWillDocument } from "@/lib/generation/lastWill";
import { isPlanFinalized } from "@/lib/planStatus";
import { markDocumentStale } from "@/lib/documentStatus";
import { isStateAvailable } from "@/lib/availableStates";

export type ActionState = { success: boolean; error?: string } | null;

type FamilyAnswer = {
  maritalStatus?: string;
  spouseName?: string;
  children?: { name: string; isMinor: boolean }[];
};

async function getFamilyAnswer(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  planId: string
): Promise<FamilyAnswer> {
  const { data } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "family")
    .maybeSingle();
  return (data?.answer as FamilyAnswer) ?? {};
}

async function saveFamilyAnswer(
  supabase: Awaited<ReturnType<typeof verifySession>>["supabase"],
  planId: string,
  answer: FamilyAnswer
): Promise<void> {
  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "family", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);
}

// Marital status and children live in their own "family" intake_responses
// key (same save-and-resume pattern as "testator"), rather than a new table
// — nothing else in the app needs to join against a child as a party/role,
// so a JSON blob is enough and avoids a migration for a will-only concept.
export async function saveMaritalStatus(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const maritalStatus = String(formData.get("marital_status") || "");
  const spouseName = String(formData.get("spouse_name") || "");

  const existing = await getFamilyAnswer(supabase, planId);
  await saveFamilyAnswer(supabase, planId, { ...existing, maritalStatus, spouseName });
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/household");
  return { success: true };
}

export async function addChild(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const name = String(formData.get("child_name") || "").trim();
  const isMinor = formData.get("is_minor") === "on";
  if (!name) return { success: false };

  const existing = await getFamilyAnswer(supabase, planId);
  const children = [...(existing.children ?? []), { name, isMinor }];
  await saveFamilyAnswer(supabase, planId, { ...existing, children });
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/household");
  return { success: true };
}

export async function removeChild(formData: FormData): Promise<void> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));
  const index = Number(formData.get("child_index"));

  const existing = await getFamilyAnswer(supabase, planId);
  const children = (existing.children ?? []).filter((_, i) => i !== index);
  await saveFamilyAnswer(supabase, planId, { ...existing, children });
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/household");
}

// Saves into intake_responses per TECHNICAL_SPEC.md §1 (normalized answers
// table for save-and-resume). Only the "testator" question — executor,
// guardian, and beneficiary data live in their own normalized tables
// (see wizard/executor, wizard/guardian, wizard/beneficiary).
// Takes/returns (prevState, result) so the client can drive useActionState —
// see submit-button.tsx — since plain server actions give no pending/success
// feedback on their own.
export async function saveHousehold(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const answer = {
    fullName: String(formData.get("full_name") || ""),
    address: String(formData.get("address") || ""),
  };
  const stateOfExecution = String(formData.get("state_of_execution") || "")
    .trim()
    .toUpperCase();
  if (!(await isStateAvailable(supabase, "wills_bundle", stateOfExecution))) {
    return { success: false, error: `The Wills bundle isn't available in ${stateOfExecution} yet.` };
  }

  const { error } = await supabase
    .from("intake_responses")
    .upsert(
      { plan_id: planId, question_key: "testator", answer },
      { onConflict: "plan_id,question_key" }
    );
  if (error) throw new Error(error.message);

  // Editable here (not just at plan creation in dashboard/actions.ts
  // startPlan) — a user who started under the wrong state previously had no
  // way to fix it short of deleting the whole plan and losing everything
  // else they'd entered.
  //
  // Only advance status to "in_progress" if the plan isn't already paid —
  // otherwise editing this form after checkout would silently un-finalize
  // an already-paid plan, showing the checkout button again and reverting
  // future regenerations to drafts (see lib/planStatus.ts).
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
  await markDocumentStale(supabase, planId, "last_will");

  revalidatePath("/wizard/household");
  revalidatePath("/dashboard");
  return { success: true };
}

// Vertical-slice document generation: reuses the prototype/ pipeline (tagged
// PDF, page numbering, watermark, footer document ID) but wired to real
// Supabase data instead of a static sample file. The actual data-gathering
// and PDF-build logic lives in lib/generation/lastWill.ts so the Stripe
// webhook can call the same code path (isDraft: false) after payment.
export async function generateDraft(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const planId = String(formData.get("plan_id"));

  const isDraft = !(await isPlanFinalized(supabase, planId));
  await generateLastWillDocument(supabase, { planId, userId: user.id, isDraft });

  revalidatePath("/wizard/household");
  revalidatePath("/dashboard");
  return { success: true };
}
