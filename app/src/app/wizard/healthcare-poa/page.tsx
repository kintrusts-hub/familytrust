import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { AgentForm, PowersForm, GenerateDraftForm } from "./healthcare-poa-forms";
import type { HealthcarePoaAnswer } from "./actions";

type PartyRow = {
  role: string;
  parties: {
    first_name: string;
    last_name: string;
    address: string | null;
    relationship_label: string | null;
  } | null;
};

export default async function WizardHealthcarePoaPage({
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

  const { data: document } = await supabase
    .from("documents")
    .select("id, status")
    .eq("plan_id", planId)
    .eq("document_type", "healthcare_poa")
    .maybeSingle();

  const { data: roles } = document
    ? await supabase
        .from("document_party_roles")
        .select("role, parties(first_name, last_name, address, relationship_label)")
        .eq("document_id", document.id)
        .in("role", ["healthcare_agent_primary", "healthcare_agent_alternate"])
    : { data: null };
  const rolesTyped = (roles ?? []) as unknown as PartyRow[];
  const primary = rolesTyped.find((r) => r.role === "healthcare_agent_primary")?.parties;
  const alternate = rolesTyped.find((r) => r.role === "healthcare_agent_alternate")?.parties;
  const fullName = (p?: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";

  const { data: healthcarePoaResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "healthcare_poa")
    .maybeSingle();
  const healthcarePoaAnswer = (healthcarePoaResponse?.answer as HealthcarePoaAnswer) ?? {};

  const { data: latestVersion } = document
    ? await supabase
        .from("document_versions")
        .select("document_code, pdf_storage_key, status")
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

  return (
    <main className="space-y-8 p-8">
      <div>
        <Link href="/dashboard" className="text-muted text-sm underline">
          ← Back to dashboard
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Healthcare Power of Attorney</h1>
        <p className="text-muted text-sm">
          Your name and address come from the identity step you already completed for this plan,
          so you don&apos;t need to re-enter them here.
        </p>
      </div>

      <AgentForm
        planId={planId}
        defaultPrimaryName={fullName(primary)}
        defaultPrimaryAddress={primary?.address ?? ""}
        defaultPrimaryRelationship={primary?.relationship_label ?? ""}
        defaultAlternateName={fullName(alternate)}
        defaultAlternateAddress={alternate?.address ?? ""}
        defaultAlternateRelationship={alternate?.relationship_label ?? ""}
      />

      <PowersForm
        planId={planId}
        defaultPowers={healthcarePoaAnswer.powers ?? []}
        defaultEffective={healthcarePoaAnswer.effective ?? "incapacity"}
      />

      <GenerateDraftForm
        planId={planId}
        status={document?.status ?? "not_started"}
        downloadUrl={downloadUrl}
        documentCode={latestVersion?.document_code}
      />
    </main>
  );
}
