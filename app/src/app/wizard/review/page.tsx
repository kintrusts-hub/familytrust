import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { WizardStepper } from "@/components/wizard-stepper";
import { GenerateDraftForm } from "../household/household-forms";
import type { SpecialProvisionsAnswer } from "../special-provisions/actions";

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

// Plain-English recap of every earlier step (WILLS_REQUIREMENTS.md §11: "a
// plain-English recap of all answers... so users can catch mistakes before
// generating legal documents"), plus the actual draft-generation control
// at the bottom — mirrors the Trusts chain's trust-review page.
export default async function WizardReviewPage({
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
  const family =
    (familyResponse?.answer as {
      maritalStatus?: string;
      spouseName?: string;
      children?: { name: string; isMinor: boolean }[];
    }) ?? {};

  const { data: document } = await supabase
    .from("documents")
    .select("id, status")
    .eq("plan_id", planId)
    .eq("document_type", "last_will")
    .maybeSingle();

  const { data: latestVersion } = document
    ? await supabase
        .from("document_versions")
        .select("document_code, pdf_storage_key")
        .eq("document_id", document.id)
        .order("version_number", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  let downloadUrl: string | null = null;
  if (latestVersion?.pdf_storage_key) {
    const { data: signed } = await supabase.storage
      .from("documents")
      .createSignedUrl(latestVersion.pdf_storage_key, 60 * 10);
    downloadUrl = signed?.signedUrl ?? null;
  }

  const { data: partyRoles } = document
    ? await supabase
        .from("document_party_roles")
        .select("role, parties(first_name, last_name, relationship_label)")
        .eq("document_id", document.id)
        .in("role", ["executor_primary", "executor_alternate", "guardian_primary", "guardian_alternate"])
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
  const primaryExecutor = byRole("executor_primary");
  const alternateExecutor = byRole("executor_alternate");
  const primaryGuardian = byRole("guardian_primary");
  const alternateGuardian = byRole("guardian_alternate");

  const { data: bequests } = document
    ? await supabase
        .from("bequests")
        .select(
          "id, share_type, asset_description, share_value, parties(first_name, last_name, relationship_label)"
        )
        .eq("document_id", document.id)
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

  const maritalLine =
    family.maritalStatus === "married" && family.spouseName
      ? `Married to ${family.spouseName}`
      : family.maritalStatus === "married"
        ? "Married"
        : family.maritalStatus === "divorced"
          ? "Divorced"
          : family.maritalStatus === "widowed"
            ? "Widowed"
            : family.maritalStatus === "single"
              ? "Unmarried"
              : "Not yet provided";
  const children = family.children ?? [];

  const { data: specialProvisionsResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "special_provisions")
    .maybeSingle();
  const specialProvisions = (specialProvisionsResponse?.answer as SpecialProvisionsAnswer) ?? {};

  return (
    <main className="space-y-8 p-8">
      <WizardStepper current="review" planId={planId} />

      <div>
        <Link
          href={`/wizard/special-provisions?plan=${planId}`}
          className="text-muted text-sm underline"
        >
          ← Back to special provisions
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Review — Step 6</h1>
        <p className="text-muted text-sm">
          Check everything below before generating your draft. You can go back to any earlier
          step to make changes.
        </p>
      </div>

      <div className="module-panel space-y-4 p-4 text-sm">
        <section>
          <h2 className="brand-heading mb-1 font-medium">You</h2>
          <p>{testator.fullName || "Not yet provided"}</p>
          <p className="text-muted">{testator.address || "Not yet provided"}</p>
        </section>

        <section>
          <h2 className="brand-heading mb-1 font-medium">Family</h2>
          <p>{maritalLine}</p>
          <p>
            {children.length
              ? children.map((c) => (c.isMinor ? `${c.name} (minor)` : c.name)).join(", ")
              : "No children"}
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-1 font-medium">Executor</h2>
          <p>Primary: {primaryExecutor || "Not yet named"}</p>
          <p>Alternate: {alternateExecutor || "Not yet named"}</p>
        </section>

        <section>
          <h2 className="brand-heading mb-1 font-medium">Guardian</h2>
          <p>Primary: {primaryGuardian || "Not yet named"}</p>
          <p>Alternate: {alternateGuardian || "Not yet named"}</p>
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
            <p>No specific bequests</p>
          )}
        </section>

        <section>
          <h2 className="brand-heading mb-1 font-medium">Special provisions</h2>
          <p>
            Pet caretaker:{" "}
            {specialProvisions.petCaretakerName
              ? specialProvisions.petCaretakerName
              : "None named"}
          </p>
          <p>
            Disinheritance:{" "}
            {specialProvisions.disinheritedNames
              ? `Excludes ${specialProvisions.disinheritedNames}`
              : "None specified"}
          </p>
          <p>
            No-contest clause: {specialProvisions.includeNoContestClause ? "Included" : "Not included"}
          </p>
          <p>
            Digital assets clause:{" "}
            {specialProvisions.includeDigitalAssetsClause ? "Included" : "Not included"}
          </p>
        </section>
      </div>

      <GenerateDraftForm
        planId={planId}
        status={document?.status ?? "not_started"}
        downloadUrl={downloadUrl}
        documentCode={latestVersion?.document_code}
      />
    </main>
  );
}
