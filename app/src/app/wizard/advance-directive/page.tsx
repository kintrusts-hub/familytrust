import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { PreferencesForm, GenerateDraftForm } from "./advance-directive-forms";
import type { AdvanceDirectiveAnswer } from "./actions";

export default async function WizardAdvanceDirectivePage({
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
    .eq("document_type", "advance_directive")
    .maybeSingle();

  const { data: preferencesResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "advance_directive")
    .maybeSingle();
  const preferences = (preferencesResponse?.answer as AdvanceDirectiveAnswer) ?? {};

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
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">
          Advance Directive (Living Will)
        </h1>
        <p className="text-muted text-sm">
          Your name and address come from the identity step you already completed for this plan,
          so you don&apos;t need to re-enter them here. These preferences state your own wishes directly — separate
          from naming a health care agent, which is what the Healthcare Power of Attorney is for.
        </p>
      </div>

      <PreferencesForm
        planId={planId}
        defaultLifeSustaining={preferences.lifeSustaining ?? ""}
        defaultArtificialNutrition={preferences.artificialNutrition ?? ""}
        defaultOrganDonation={preferences.organDonation ?? ""}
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
