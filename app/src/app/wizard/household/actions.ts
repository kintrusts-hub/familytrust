"use server";

import { randomBytes, createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";
import { buildLastWillPdf } from "@/lib/templates/lastWillPdf";
import type { SpecialProvisionsAnswer } from "../special-provisions/actions";

export type ActionState = { success: boolean } | null;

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
  const { error: planError } = await supabase
    .from("plans")
    .update({ status: "in_progress", state_of_execution: stateOfExecution })
    .eq("id", planId);
  if (planError) throw new Error(planError.message);

  revalidatePath("/wizard/household");
  revalidatePath("/dashboard");
  return { success: true };
}

// Vertical-slice document generation: reuses the prototype/ pipeline (tagged
// PDF, page numbering, watermark, footer document ID) but wired to real
// Supabase data instead of a static sample file.
export async function generateDraft(_prevState: ActionState, formData: FormData): Promise<ActionState> {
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
    .eq("document_type", "last_will")
    .single();
  if (documentError || !document) throw new Error(documentError?.message ?? "Document not found");

  const { data: testatorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "testator")
    .maybeSingle();
  const testator = (testatorResponse?.answer as { fullName?: string; address?: string }) ?? {};

  const family = await getFamilyAnswer(supabase, planId);
  // A former spouse is deliberately never named here: most states
  // automatically revoke any gift/appointment to an ex-spouse once a divorce
  // is final regardless of the will's wording, so only the *current* marital
  // status matters for Article I (see helper-text-content.ts "marital_status").
  const maritalStatement =
    family.maritalStatus === "married" && family.spouseName
      ? `I am currently married to ${family.spouseName}.`
      : family.maritalStatus === "married"
        ? "I am currently married."
        : family.maritalStatus === "divorced"
          ? "I am currently divorced."
          : family.maritalStatus === "widowed"
            ? "I am currently widowed."
            : family.maritalStatus === "single"
              ? "I am currently unmarried."
              : "[Marital status not yet provided]";
  const children = family.children ?? [];
  const childrenStatement = children.length
    ? `I have the following children: ${children
        .map((c) => (c.isMinor ? `${c.name} (a minor)` : c.name))
        .join(", ")}.`
    : "I have no children.";
  const familyStatement = `${maritalStatement} ${childrenStatement}`;

  const { data: partyRoles } = await supabase
    .from("document_party_roles")
    .select("role, parties(first_name, last_name, relationship_label)")
    .eq("document_id", document.id)
    .in("role", ["executor_primary", "executor_alternate", "guardian_primary", "guardian_alternate"]);
  const partyRolesTyped = (partyRoles ?? []) as unknown as {
    role: string;
    parties: { first_name: string; last_name: string; relationship_label: string | null } | null;
  }[];
  const fullName = (p: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";
  // Relationship (e.g. "daughter") is optional context, not a required legal
  // field — folded into the display name as "Name (my relationship)" so the
  // PDF template doesn't need to know about it separately.
  const withRelationship = (name: string, relationship: string) =>
    relationship ? `${name} (my ${relationship})` : name;
  const byRole = (role: string) => {
    const p = partyRolesTyped.find((r) => r.role === role)?.parties ?? null;
    return withRelationship(fullName(p), p?.relationship_label ?? "");
  };
  const primaryExecutorName = byRole("executor_primary");
  const alternateExecutorName = byRole("executor_alternate");
  const primaryGuardianName = byRole("guardian_primary");
  const alternateGuardianName = byRole("guardian_alternate");

  const { data: bequestRows } = await supabase
    .from("bequests")
    .select("share_type, asset_description, share_value, parties(first_name, last_name, relationship_label)")
    .eq("document_id", document.id);
  const bequestRowsTyped = (bequestRows ?? []) as unknown as {
    share_type: string;
    asset_description: string;
    share_value: string | null;
    parties: { first_name: string; last_name: string; relationship_label: string | null } | null;
  }[];
  const residuaryParty = bequestRowsTyped.find((b) => b.share_type === "residuary")?.parties ?? null;
  const beneficiarySummary = withRelationship(fullName(residuaryParty), residuaryParty?.relationship_label ?? "");
  const bequests = bequestRowsTyped
    .filter((b) => b.share_type !== "residuary")
    .map((b) => ({
      assetDescription: b.asset_description,
      beneficiary: withRelationship(fullName(b.parties), b.parties?.relationship_label ?? ""),
      share: b.share_value || "Entire item",
    }));

  const { data: specialProvisionsResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "special_provisions")
    .maybeSingle();
  const specialProvisions = (specialProvisionsResponse?.answer as SpecialProvisionsAnswer) ?? {};

  // Special provisions are all opt-in, so each becomes its own Article only
  // when the user actually provided something — unlike Articles I-IV, which
  // are always present (with a placeholder) since every will needs them.
  const petCareStatement = specialProvisions.petCaretakerName
    ? `I appoint ${specialProvisions.petCaretakerName} to care for any pets I own at the time of ` +
      `my death.${specialProvisions.petCareInstructions ? ` ${specialProvisions.petCareInstructions}` : ""}`
    : null;
  const disinheritanceStatement = specialProvisions.disinheritedNames
    ? `I have intentionally made no provision in this Will for the following individual(s): ` +
      `${specialProvisions.disinheritedNames}.`
    : null;
  const noContestStatement = specialProvisions.includeNoContestClause
    ? "If any beneficiary under this Will contests its validity or any of its provisions in a " +
      "legal proceeding without probable cause, any share or interest given to that beneficiary " +
      "under this Will is revoked."
    : null;
  const digitalAssetsStatement = specialProvisions.includeDigitalAssetsClause
    ? "I authorize my Executor to access, control, and manage my digital assets and electronic " +
      "communications, to the extent permitted by applicable law (including the Revised Uniform " +
      "Fiduciary Access to Digital Assets Act), as if my Executor were the owner of those assets."
    : null;

  // Fall back to the prototype's IL defaults if the counsel-approved ruleset
  // (TECHNICAL_SPEC.md §3) hasn't been seeded for this state yet.
  let rule = { witness_count: 2, self_proving_affidavit_available: true };
  const { data: jurisdiction } = await supabase
    .from("jurisdictions")
    .select("id")
    .eq("state_code", plan.state_of_execution)
    .maybeSingle();
  if (jurisdiction) {
    const { data: ruleRow } = await supabase
      .from("document_type_rules")
      .select("witness_count, self_proving_affidavit_available")
      .eq("jurisdiction_id", jurisdiction.id)
      .eq("document_type", "last_will")
      .eq("status", "approved")
      .maybeSingle();
    if (ruleRow) rule = ruleRow;
  }

  const documentCode = `WIL-${randomBytes(4).toString("hex")}`;
  const pdfBuffer = await buildLastWillPdf({
    data: {
      testatorName: testator.fullName || "[Not yet provided]",
      testatorAddress: testator.address || "[Not yet provided]",
      stateOfExecution: plan.state_of_execution,
      familyStatement,
      primaryExecutorName: primaryExecutorName || "[none named yet]",
      alternateExecutorName: alternateExecutorName || "[none named yet]",
      primaryGuardianName: primaryGuardianName || "[none named yet]",
      alternateGuardianName: alternateGuardianName || "[none named yet]",
      beneficiarySummary: beneficiarySummary || "[none named yet]",
      bequests,
      petCareStatement,
      disinheritanceStatement,
      noContestStatement,
      digitalAssetsStatement,
    },
    rule,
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
    answer_snapshot: {
      testator,
      family,
      primaryExecutorName,
      alternateExecutorName,
      primaryGuardianName,
      alternateGuardianName,
      beneficiarySummary,
      bequests,
      specialProvisions,
    },
    document_code: documentCode,
  });
  if (versionError) throw new Error(versionError.message);

  await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);

  revalidatePath("/wizard/household");
  revalidatePath("/dashboard");
  return { success: true };
}
