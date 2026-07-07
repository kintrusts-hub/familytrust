import "server-only";
import { randomBytes, createHash } from "node:crypto";
import type { createClient } from "@/lib/supabase/server";
import { buildLastWillPdf } from "@/lib/templates/lastWillPdf";
import type { SpecialProvisionsAnswer } from "@/app/wizard/special-provisions/actions";

// Shared by the interactive wizard action (wizard/household/actions.ts,
// isDraft: true) and the Stripe webhook's post-payment regeneration
// (isDraft: false) — the DB reads, PDF build, and version-save logic must
// stay identical between the free preview and the paid final copy, only the
// watermark differs.
type DbClient = Awaited<ReturnType<typeof createClient>>;

type FamilyAnswer = {
  maritalStatus?: string;
  spouseName?: string;
  children?: { name: string; isMinor: boolean }[];
};

export async function generateLastWillDocument(
  supabase: DbClient,
  { planId, userId, isDraft }: { planId: string; userId: string; isDraft: boolean }
): Promise<void> {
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

  const { data: familyResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "family")
    .maybeSingle();
  const family = (familyResponse?.answer as FamilyAnswer) ?? {};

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
    isDraft,
  });
  const pdfHash = createHash("sha256").update(pdfBuffer).digest("hex");
  const storageKey = `${userId}/${document.id}/${documentCode}.pdf`;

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
    status: isDraft ? "draft" : "final",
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
}
