import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { saveExecutor } from "./actions";
import { HelperText } from "@/components/helper-text";

type PartyRow = {
  role: string;
  parties: { first_name: string; last_name: string; address: string | null } | null;
};

export default async function WizardExecutorPage({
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
    .select("id")
    .eq("plan_id", planId)
    .eq("document_type", "last_will")
    .maybeSingle();

  const { data: roles } = document
    ? await supabase
        .from("document_party_roles")
        .select("role, parties(first_name, last_name, address)")
        .eq("document_id", document.id)
        .in("role", ["executor_primary", "executor_alternate"])
    : { data: null };

  const rolesTyped = (roles ?? []) as unknown as PartyRow[];
  const primary = rolesTyped.find((r) => r.role === "executor_primary")?.parties;
  const alternate = rolesTyped.find((r) => r.role === "executor_alternate")?.parties;
  const fullName = (p?: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";

  return (
    <main className="mx-auto max-w-xl space-y-8 p-8">
      <div>
        <Link href={`/wizard/household?plan=${planId}`} className="text-sm text-gray-500 underline">
          ← Back to household
        </Link>
        <h1 className="mb-1 mt-2 text-xl font-semibold">Executor — Step 2</h1>
        <p className="text-sm text-gray-500">
          Who should carry out the instructions in your will? You can name a backup in case your
          first choice is unable or unwilling to serve.
        </p>
      </div>

      <form action={saveExecutor} className="space-y-3 rounded border p-4">
        <input type="hidden" name="plan_id" value={planId} />

        <h2 className="text-sm font-semibold">Primary executor</h2>
        <label className="block text-sm">
          Full legal name
          <HelperText questionKey="executor_selection" />
          <input
            name="primary_name"
            defaultValue={fullName(primary)}
            required
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Address
          <HelperText questionKey="executor_address" />
          <input
            name="primary_address"
            defaultValue={primary?.address ?? ""}
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>

        <h2 className="mt-4 text-sm font-semibold">Alternate executor (optional)</h2>
        <label className="block text-sm">
          Full legal name
          <HelperText questionKey="executor_alternate" />
          <input
            name="alternate_name"
            defaultValue={fullName(alternate)}
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Address
          <input
            name="alternate_address"
            defaultValue={alternate?.address ?? ""}
            className="mt-1 w-full rounded border px-3 py-2"
          />
        </label>

        <button type="submit" className="rounded bg-black px-3 py-2 text-white">
          Save
        </button>
      </form>

      <Link href={`/wizard/household?plan=${planId}`} className="text-sm underline">
        Done for now — back to household step to generate a draft
      </Link>
    </main>
  );
}
