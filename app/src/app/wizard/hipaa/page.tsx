import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { AddAuthorizedPersonForm, AuthorizedPersonsList, GenerateDraftForm } from "./hipaa-forms";

type RoleRow = {
  id: string;
  parties: { first_name: string; last_name: string; relationship_label: string | null } | null;
};

export default async function WizardHipaaPage({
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
    .eq("document_type", "hipaa_authorization")
    .maybeSingle();

  const { data: roles } = document
    ? await supabase
        .from("document_party_roles")
        .select("id, parties(first_name, last_name, relationship_label)")
        .eq("document_id", document.id)
        .eq("role", "hipaa_authorized")
    : { data: null };
  const rolesTyped = (roles ?? []) as unknown as RoleRow[];
  const people = rolesTyped
    .filter((r) => r.parties)
    .map((r) => ({
      roleId: r.id,
      name: `${r.parties!.first_name} ${r.parties!.last_name}`.trim(),
      relationship: r.parties!.relationship_label ?? "",
    }));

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
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">HIPAA Authorization</h1>
        <p className="text-muted text-sm">
          Your name and address come from the identity step you already completed for this plan,
          so you don&apos;t need to re-enter them here. Name anyone you want able to receive your
          medical information.
        </p>
      </div>

      <div className="space-y-3">
        <AddAuthorizedPersonForm planId={planId} />
        <AuthorizedPersonsList planId={planId} people={people} />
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
