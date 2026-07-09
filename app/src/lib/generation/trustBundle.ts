import "server-only";
import { randomBytes, createHash } from "node:crypto";
import type { createClient } from "@/lib/supabase/server";
import { buildRltPdf } from "@/lib/templates/rltPdf";
import { buildPourOverWillPdf } from "@/lib/templates/pourOverWillPdf";
import { buildCertificateOfTrustPdf } from "@/lib/templates/certificateOfTrustPdf";
import { buildBillOfTransferPdf } from "@/lib/templates/billOfTransferPdf";
import { getDocumentTypeRule } from "@/lib/legalRules";
import type { GrantorAnswer } from "@/app/wizard/trust-grantor/actions";
import type { TrustSpecialProvisionsAnswer } from "@/app/wizard/trust-special-provisions/actions";
import type { TrustAssetsAnswer } from "@/app/wizard/trust-assets/actions";

type DbClient = Awaited<ReturnType<typeof createClient>>;

// TRUSTS_REQUIREMENTS.md §4/§5/§7: the RLT, its pour-over will, a
// Certificate of Trust, and a Bill of Transfer (general assignment of
// personal property) are never sold or generated separately — one call
// produces all four document_versions rows, same as wizard/trust-review's
// interactive generateTrustDraft (isDraft: true) and the Stripe webhook's
// post-payment regeneration (isDraft: false). Healthcare POA/Durable POA/
// Advance Directive/HIPAA are also part of the Trusts bundle but are
// generated independently via their own single-page wizards, mirroring how
// the Wills bundle already handles those four document types.
export async function generateTrustBundleDocuments(
  supabase: DbClient,
  { planId, userId, isDraft }: { planId: string; userId: string; isDraft: boolean }
): Promise<void> {
  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("id, state_of_execution")
    .eq("id", planId)
    .single();
  if (planError || !plan) throw new Error(planError?.message ?? "Plan not found");

  const { data: rltDocument, error: rltError } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "rlt")
    .single();
  if (rltError || !rltDocument) throw new Error(rltError?.message ?? "RLT document not found");

  const { data: pourOverDocument, error: pourOverError } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "pour_over_will")
    .single();
  if (pourOverError || !pourOverDocument) {
    throw new Error(pourOverError?.message ?? "Pour-over will document not found");
  }

  const { data: certDocument, error: certError } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "certificate_of_trust")
    .single();
  if (certError || !certDocument) {
    throw new Error(certError?.message ?? "Certificate of trust document not found");
  }

  const { data: botDocument, error: botError } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "personal_property_assignment")
    .single();
  if (botError || !botDocument) {
    throw new Error(botError?.message ?? "Bill of transfer document not found");
  }

  const { data: grantorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "grantor")
    .maybeSingle();
  const grantor = (grantorResponse?.answer as GrantorAnswer) ?? {};

  const { data: partyRoles } = await supabase
    .from("document_party_roles")
    .select("role, parties(first_name, last_name)")
    .eq("document_id", rltDocument.id)
    .in("role", ["trustee_initial", "trustee_successor_primary", "trustee_successor_alternate"]);
  const partyRolesTyped = (partyRoles ?? []) as unknown as {
    role: string;
    parties: { first_name: string; last_name: string } | null;
  }[];
  const fullName = (p: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";
  const byRole = (role: string) => fullName(partyRolesTyped.find((r) => r.role === role)?.parties ?? null);
  const initialTrusteeName = byRole("trustee_initial");
  const successorTrusteePrimaryName = byRole("trustee_successor_primary");
  const successorTrusteeAlternateName = byRole("trustee_successor_alternate");

  const { data: bequestRows } = await supabase
    .from("bequests")
    .select("share_type, asset_description, share_value, parties(first_name, last_name, relationship_label)")
    .eq("document_id", rltDocument.id);
  const bequestRowsTyped = (bequestRows ?? []) as unknown as {
    share_type: string;
    asset_description: string;
    share_value: string | null;
    parties: { first_name: string; last_name: string; relationship_label: string | null } | null;
  }[];
  const withRelationship = (name: string, relationship: string) =>
    relationship ? `${name} (${relationship})` : name;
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
    .eq("question_key", "trust_special_provisions")
    .maybeSingle();
  const specialProvisions = (specialProvisionsResponse?.answer as TrustSpecialProvisionsAnswer) ?? {};

  const distributionStatement =
    specialProvisions.distributionStyle === "staggered"
      ? "Each beneficiary's share shall be held and distributed in stages: one-third upon " +
        "reaching age 25, one-half of the remaining balance upon reaching age 30, and the " +
        "remaining balance upon reaching age 35."
      : specialProvisions.distributionStyle === "hems"
        ? "The Trustee may distribute so much of the income and principal of each beneficiary's " +
          "share as the Trustee determines is necessary for that beneficiary's health, " +
          "education, maintenance, and support."
        : specialProvisions.distributionStyle === "discretionary"
          ? "The Trustee may distribute income and principal among the beneficiaries in such " +
            "amounts and at such times as the Trustee, in the Trustee's sole discretion, " +
            "determines to be in the beneficiaries' best interests."
          : "The Trustee shall distribute each beneficiary's share outright, in a single " +
            "distribution.";

  const spendthriftStatement = specialProvisions.includeSpendthriftClause
    ? "No beneficiary may assign, pledge, or otherwise transfer any interest in the trust " +
      "property before actual receipt, and such interest shall not be subject to the claims of " +
      "any beneficiary's creditors to the extent permitted by applicable law."
    : null;
  const noContestStatement = specialProvisions.includeNoContestClause
    ? "If any beneficiary under this trust contests its validity or any of its provisions in a " +
      "legal proceeding without probable cause, any share or interest given to that beneficiary " +
      "under this trust is revoked."
    : null;

  const { data: assetsResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "trust_assets")
    .maybeSingle();
  const assetsAnswer = (assetsResponse?.answer as TrustAssetsAnswer) ?? {};
  const assets = assetsAnswer.assets ?? [];

  const trustName = grantor.trustName || "[Trust name not yet provided]";
  const grantorName = grantor.fullName || "[Not yet provided]";
  const grantorAddress = grantor.address || "[Not yet provided]";

  const rltRule = await getDocumentTypeRule(supabase, plan.state_of_execution, "rlt");
  const pourOverRule = await getDocumentTypeRule(supabase, plan.state_of_execution, "pour_over_will");

  const rltDocumentCode = `RLT-${randomBytes(4).toString("hex")}`;
  const rltPdfBuffer = await buildRltPdf({
    data: {
      grantorName,
      grantorAddress,
      stateOfExecution: plan.state_of_execution,
      trustName,
      initialTrusteeName: initialTrusteeName || "[none named yet]",
      successorTrusteePrimaryName: successorTrusteePrimaryName || "[none named yet]",
      successorTrusteeAlternateName: successorTrusteeAlternateName || "[none named yet]",
      beneficiarySummary: beneficiarySummary || "[none named yet]",
      bequests,
      distributionStatement,
      spendthriftStatement,
      noContestStatement,
      assets,
    },
    documentCode: rltDocumentCode,
    isDraft,
    notarizationRequired: rltRule.notarizationRequired,
    witnessCount: rltRule.witnessCount,
  });

  const pourOverDocumentCode = `POW-${randomBytes(4).toString("hex")}`;
  const pourOverPdfBuffer = await buildPourOverWillPdf({
    data: {
      testatorName: grantorName,
      testatorAddress: grantorAddress,
      stateOfExecution: plan.state_of_execution,
      trustName,
      executorPrimaryName: successorTrusteePrimaryName || "[none named yet]",
      executorAlternateName: successorTrusteeAlternateName || "[none named yet]",
    },
    documentCode: pourOverDocumentCode,
    isDraft,
    witnessCount: pourOverRule.witnessCount,
  });

  const certDocumentCode = `COT-${randomBytes(4).toString("hex")}`;
  const certPdfBuffer = await buildCertificateOfTrustPdf({
    data: {
      grantorName,
      trustName,
      stateOfExecution: plan.state_of_execution,
      trusteeName: initialTrusteeName || "[none named yet]",
    },
    documentCode: certDocumentCode,
    isDraft,
  });

  const botDocumentCode = `BOT-${randomBytes(4).toString("hex")}`;
  const botPdfBuffer = await buildBillOfTransferPdf({
    data: {
      grantorName,
      trustName,
      stateOfExecution: plan.state_of_execution,
      trusteeName: initialTrusteeName || "[none named yet]",
      assets,
    },
    documentCode: botDocumentCode,
    isDraft,
  });

  async function saveVersion(document: { id: string }, pdfBuffer: Buffer, documentCode: string) {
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
      answer_snapshot: { grantor, specialProvisions, assets },
      document_code: documentCode,
    });
    if (versionError) throw new Error(versionError.message);

    await supabase.from("documents").update({ status: "ready" }).eq("id", document.id);
  }

  await saveVersion(rltDocument, rltPdfBuffer, rltDocumentCode);
  await saveVersion(pourOverDocument, pourOverPdfBuffer, pourOverDocumentCode);
  await saveVersion(certDocument, certPdfBuffer, certDocumentCode);
  await saveVersion(botDocument, botPdfBuffer, botDocumentCode);
}
