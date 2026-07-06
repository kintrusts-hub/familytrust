import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { saveHousehold, generateDraft } from "./actions";
import { HelperText } from "@/components/helper-text";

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

  const { data: testatorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "testator")
    .maybeSingle();
  const testator = (testatorResponse?.answer as { fullName?: string; address?: string }) ?? {};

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
    <main className="mx-auto max-w-xl space-y-8 p-8">
      <div>
        <Link href="/dashboard" className="text-sm text-gray-500 underline">
          ← Back to dashboard
        </Link>
        <h1 className="mb-1 mt-2 text-xl font-semibold">Household — Step 1</h1>
        <p className="text-sm text-gray-500">
          This is a vertical-slice demo step. Executor, guardian, and beneficiary steps aren&apos;t
          built yet — the draft below uses placeholder text for those.
        </p>
      </div>

      <form action={saveHousehold} className="space-y-3 rounded border p-4">
        <input type="hidden" name="plan_id" value={planId} />
        <label className="block text-sm">
          Full legal name
          <HelperText questionKey="testator_full_name" />
          <input
            name="full_name"
            defaultValue={testator.fullName ?? ""}
            required
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>

        <label className="block text-sm">
          Address
          <HelperText questionKey="testator_address" />
          <input
            name="address"
            defaultValue={testator.address ?? ""}
            required
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>

        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Save
        </button>
      </form>

      <Link href={`/wizard/executor?plan=${planId}`} className="block text-sm underline">
        Next: Executor →
      </Link>

      <form action={generateDraft} className="space-y-3 rounded border p-4">
        <input type="hidden" name="plan_id" value={planId} />
        <p className="text-sm">
          Document status: <span className="uppercase">{document?.status ?? "not_started"}</span>
        </p>
        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Generate draft Last Will (PDF)
        </button>
        {downloadUrl && (
          <p className="text-sm">
            Latest version{" "}
            <span className="font-mono text-xs">{latestVersion?.document_code}</span> —{" "}
            <a href={downloadUrl} className="underline">
              download
            </a>
          </p>
        )}
      </form>
    </main>
  );
}
