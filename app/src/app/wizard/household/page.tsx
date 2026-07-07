import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { WizardStepper } from "@/components/wizard-stepper";
import {
  HouseholdForm,
  FamilyForm,
  AddChildForm,
  ChildrenList,
  GenerateDraftForm,
} from "./household-forms";

export default async function WizardHouseholdPage({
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

  const { data: plan } = await supabase
    .from("plans")
    .select("state_of_execution")
    .eq("id", planId)
    .maybeSingle();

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
      <WizardStepper current="household" planId={planId} />

      <div>
        <Link href="/dashboard" className="text-muted text-sm underline">
          ← Back to dashboard
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Household — Step 1</h1>
        <p className="text-muted text-sm">
          This is a vertical-slice demo step. Witnesses and other document types (POA, healthcare
          directive, etc.) aren&apos;t built yet.
        </p>
      </div>

      <HouseholdForm
        planId={planId}
        defaultFullName={testator.fullName ?? ""}
        defaultAddress={testator.address ?? ""}
        defaultStateOfExecution={plan?.state_of_execution ?? "IL"}
      />

      <FamilyForm
        planId={planId}
        defaultMaritalStatus={family.maritalStatus ?? ""}
        defaultSpouseName={family.spouseName ?? ""}
      />

      <div className="space-y-3">
        <AddChildForm planId={planId} />
        <ChildrenList planId={planId} kids={family.children ?? []} />
      </div>

      <Link href={`/wizard/executor?plan=${planId}`} className="block text-sm underline">
        Next: Executor →
      </Link>

      <GenerateDraftForm
        planId={planId}
        status={document?.status ?? "not_started"}
        downloadUrl={downloadUrl}
        documentCode={latestVersion?.document_code}
      />
    </main>
  );
}
