import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { TrustWizardStepper } from "@/components/trust-wizard-stepper";
import { StatusBadge } from "@/components/status-badge";
import { GenerateDraftForm } from "./generate-form";
import type { GrantorAnswer } from "../trust-grantor/actions";
import type { TrustSpecialProvisionsAnswer } from "../trust-special-provisions/actions";
import type { TrustAssetsAnswer } from "../trust-assets/actions";

type PartyRow = {
  role: string;
  parties: { first_name: string; last_name: string; relationship_label: string | null } | null;
};

type BequestRow = {
  id: string;
  share_type: string;
  asset_description: string;
  share_value: string | null;
  parties: { first_name: string; last_name: string; relationship_label: string | null } | null;
};

const DOCUMENT_TYPES = [
  { type: "rlt", label: "Revocable Living Trust" },
  { type: "pour_over_will", label: "Pour-Over Will" },
  { type: "certificate_of_trust", label: "Certificate of Trust" },
  { type: "personal_property_assignment", label: "Bill of Transfer" },
] as const;

// These four aren't part of this page's combined generator — each has its
// own single-page wizard (with its own agent/preference questions) reached
// from a dashboard card, same as the Wills bundle's equivalent documents.
// Listed here too, read-only, so "8 documents on the dashboard but only 4
// ready here" isn't a surprise.
const STANDALONE_DOCUMENT_TYPES = [
  { type: "healthcare_poa", label: "Healthcare Power of Attorney", wizardHref: "/wizard/healthcare-poa" },
  { type: "advance_directive", label: "Advance Directive", wizardHref: "/wizard/advance-directive" },
  { type: "durable_poa", label: "Durable (Financial) Power of Attorney", wizardHref: "/wizard/poa" },
  { type: "hipaa_authorization", label: "HIPAA Authorization", wizardHref: "/wizard/hipaa" },
] as const;

type Supabase = Awaited<ReturnType<typeof verifySession>>["supabase"];

// A joint trust plan has two pour_over_will rows (one per spouse,
// disambiguated by grantor_slot) instead of the usual one — every other
// type still has exactly one row, matching prior behavior exactly.
async function loadDocumentStatuses<T extends { type: string; label: string }>(
  supabase: Supabase,
  planId: string,
  types: readonly T[]
): Promise<(T & { status: string; downloadUrl: string | null; documentCode?: string })[]> {
  const grouped = await Promise.all(
    types.map(async (t) => {
      const { data: documents } = await supabase
        .from("documents")
        .select("id, status, grantor_slot")
        .eq("plan_id", planId)
        .eq("document_type", t.type)
        .order("grantor_slot", { ascending: true, nullsFirst: true });

      if (!documents || documents.length === 0) {
        return [{ ...t, status: "not_started", downloadUrl: null, documentCode: undefined }];
      }

      return Promise.all(
        documents.map(async (document) => {
          const { data: latestVersion } = await supabase
            .from("document_versions")
            .select("document_code, pdf_storage_key")
            .eq("document_id", document.id)
            .order("version_number", { ascending: false })
            .limit(1)
            .maybeSingle();

          let downloadUrl: string | null = null;
          if (latestVersion?.pdf_storage_key) {
            const { data: signed } = await supabase.storage
              .from("documents")
              .createSignedUrl(latestVersion.pdf_storage_key, 60 * 10);
            downloadUrl = signed?.signedUrl ?? null;
          }

          const label =
            document.grantor_slot === "grantor_1"
              ? `${t.label} — Grantor 1`
              : document.grantor_slot === "grantor_2"
                ? `${t.label} — Grantor 2`
                : t.label;

          return {
            ...t,
            label,
            status: document.status,
            downloadUrl,
            documentCode: latestVersion?.document_code,
          };
        })
      );
    })
  );
  return grouped.flat();
}

const DISTRIBUTION_LABELS: Record<string, string> = {
  outright: "Outright, all at once",
  staggered: "Staggered by age",
  hems: "Health, education, maintenance & support (HEMS)",
  discretionary: "Fully at the trustee's discretion",
};

export default async function WizardTrustReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan: planId } = await searchParams;
  const { supabase } = await verifySession();

  if (!planId) {
    return (
      <p className="p-8">
        Missing plan.{" "}
        <Link href="/dashboard" className="underline">
          Go back to the dashboard
        </Link>
        .
      </p>
    );
  }

  const { data: grantorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "grantor")
    .maybeSingle();
  const grantor = (grantorResponse?.answer as GrantorAnswer) ?? {};

  const { data: rltDocument } = await supabase
    .from("documents")
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "rlt")
    .maybeSingle();

  const { data: partyRoles } = rltDocument
    ? await supabase
        .from("document_party_roles")
        .select("role, parties(first_name, last_name, relationship_label)")
        .eq("document_id", rltDocument.id)
        .in("role", ["trustee_initial", "trustee_successor_primary", "trustee_successor_alternate"])
    : { data: null };
  const partyRolesTyped = (partyRoles ?? []) as unknown as PartyRow[];
  const fullName = (p?: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";
  const withRelationship = (name: string, relationship?: string | null) =>
    name && relationship ? `${name} (${relationship})` : name;
  const byRole = (role: string) => {
    const p = partyRolesTyped.find((r) => r.role === role)?.parties ?? null;
    return withRelationship(fullName(p), p?.relationship_label);
  };
  const initialTrustee = byRole("trustee_initial");
  const successorPrimary = byRole("trustee_successor_primary");
  const successorAlternate = byRole("trustee_successor_alternate");

  const { data: bequests } = rltDocument
    ? await supabase
        .from("bequests")
        .select(
          "id, share_type, asset_description, share_value, parties(first_name, last_name, relationship_label)"
        )
        .eq("document_id", rltDocument.id)
    : { data: null };
  const bequestsTyped = (bequests ?? []) as unknown as BequestRow[];
  const residuary = bequestsTyped.find((b) => b.share_type === "residuary");
  const residuaryName = withRelationship(fullName(residuary?.parties), residuary?.parties?.relationship_label);
  const specificBequests = bequestsTyped
    .filter((b) => b.share_type !== "residuary")
    .map((b) => ({
      id: b.id,
      assetDescription: b.asset_description,
      beneficiary: withRelationship(fullName(b.parties), b.parties?.relationship_label),
      share: b.share_value || "Entire item",
    }));

  const { data: specialProvisionsResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "trust_special_provisions")
    .maybeSingle();
  const specialProvisions = (specialProvisionsResponse?.answer as TrustSpecialProvisionsAnswer) ?? {};

  const { data: assetsResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "trust_assets")
    .maybeSingle();
  const assets = ((assetsResponse?.answer as TrustAssetsAnswer) ?? {}).assets ?? [];

  const documents = await loadDocumentStatuses(supabase, planId, DOCUMENT_TYPES);
  const standaloneDocuments = await loadDocumentStatuses(supabase, planId, STANDALONE_DOCUMENT_TYPES);

  return (
    <main className="space-y-8 p-8">
      <TrustWizardStepper current="review" planId={planId} />

      <div>
        <Link href={`/wizard/trust-assets?plan=${planId}`} className="text-muted text-sm underline">
          ← Back to assets
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Review — Step 6</h1>
        <p className="text-muted text-sm">
          Check everything below, then generate your draft. This produces all four documents
          together — the trust, its pour-over will, a Certificate of Trust, and a Bill of Transfer
          for personal property. Your Healthcare POA, Advance Directive, Durable POA, and HIPAA
          Authorization each have their own short questionnaire, listed below.
        </p>
      </div>

      <div className="module-panel space-y-4 p-4 text-sm">
        <section>
          <h2 className="brand-heading mb-1 font-medium">Grantor &amp; Trust</h2>
          <p>{grantor.fullName || "Not yet provided"}</p>
          <p className="text-muted">{grantor.address || "Not yet provided"}</p>
          <p>{grantor.trustName || "Trust name not yet provided"}</p>
        </section>

        <section>
          <h2 className="brand-heading mb-1 font-medium">Trustee</h2>
          <p>Initial: {initialTrustee || "Not yet named"}</p>
          <p>Successor (primary): {successorPrimary || "Not yet named"}</p>
          <p>Successor (alternate): {successorAlternate || "Not yet named"}</p>
        </section>

        <section>
          <h2 className="brand-heading mb-1 font-medium">Beneficiaries</h2>
          <p>Residuary (everything else): {residuaryName || "Not yet named"}</p>
          {specificBequests.length ? (
            <ul className="mt-1 space-y-1">
              {specificBequests.map((b) => (
                <li key={b.id}>
                  {b.assetDescription} → {b.beneficiary} ({b.share})
                </li>
              ))}
            </ul>
          ) : (
            <p>No specific distributions</p>
          )}
        </section>

        <section>
          <h2 className="brand-heading mb-1 font-medium">Special provisions</h2>
          <p>
            Distribution style:{" "}
            {DISTRIBUTION_LABELS[specialProvisions.distributionStyle ?? "outright"]}
          </p>
          <p>Spendthrift clause: {specialProvisions.includeSpendthriftClause ? "Included" : "Not included"}</p>
          <p>No-contest clause: {specialProvisions.includeNoContestClause ? "Included" : "Not included"}</p>
        </section>

        <section>
          <h2 className="brand-heading mb-1 font-medium">Assets</h2>
          {assets.length ? (
            <ul className="space-y-1">
              {assets.map((asset, i) => (
                <li key={`${asset}-${i}`}>{asset}</li>
              ))}
            </ul>
          ) : (
            <p>No assets listed</p>
          )}
        </section>
      </div>

      <GenerateDraftForm planId={planId} documents={documents} />

      <div className="module-panel space-y-3 p-4">
        <h2 className="brand-heading text-sm font-medium">Also included in your Trusts bundle</h2>
        <ul className="space-y-2 text-sm">
          {standaloneDocuments.map((doc) => (
            <li key={doc.type} className="flex items-center justify-between gap-3">
              <span>{doc.label}</span>
              <span className="flex items-center gap-3">
                <StatusBadge status={doc.status} />
                {doc.downloadUrl ? (
                  <a href={doc.downloadUrl} className="text-xs underline">
                    download
                  </a>
                ) : (
                  <Link href={`${doc.wizardHref}?plan=${planId}`} className="text-xs underline">
                    Continue →
                  </Link>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
