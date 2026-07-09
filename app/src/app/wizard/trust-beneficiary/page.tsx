import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { TrustWizardStepper } from "@/components/trust-wizard-stepper";
import { ResiduaryForm, AddBequestForm, BequestList } from "./beneficiary-forms";

type BequestRow = {
  id: string;
  share_type: string;
  asset_description: string;
  share_value: string | null;
  parties: {
    first_name: string;
    last_name: string;
    address: string | null;
    relationship_label: string | null;
  } | null;
};

export default async function WizardTrustBeneficiaryPage({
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
    .eq("document_type", "rlt")
    .maybeSingle();

  const { data: bequests } = document
    ? await supabase
        .from("bequests")
        .select(
          "id, share_type, asset_description, share_value, parties(first_name, last_name, address, relationship_label)"
        )
        .eq("document_id", document.id)
    : { data: null };

  const bequestsTyped = (bequests ?? []) as unknown as BequestRow[];
  const fullName = (p?: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";

  const residuary = bequestsTyped.find((b) => b.share_type === "residuary");
  const specificBequests = bequestsTyped
    .filter((b) => b.share_type !== "residuary")
    .map((b) => ({
      id: b.id,
      assetDescription: b.asset_description,
      beneficiaryName: fullName(b.parties),
      relationship: b.parties?.relationship_label ?? null,
      share: b.share_value,
    }));

  return (
    <main className="space-y-8 p-8">
      <TrustWizardStepper current="beneficiary" planId={planId} />

      <div>
        <Link href={`/wizard/trust-trustee?plan=${planId}`} className="text-muted text-sm underline">
          ← Back to trustee
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Beneficiaries — Step 3</h1>
        <p className="text-muted text-sm">
          Who should receive the trust&apos;s property? Name a residuary (remainder) beneficiary
          for everything not specifically listed, and add specific distributions for particular
          items if you have any.
        </p>
      </div>

      <ResiduaryForm
        planId={planId}
        defaultName={fullName(residuary?.parties)}
        defaultAddress={residuary?.parties?.address ?? ""}
        defaultRelationship={residuary?.parties?.relationship_label ?? ""}
      />

      <div className="space-y-3">
        <AddBequestForm planId={planId} />
        <BequestList planId={planId} bequests={specificBequests} />
      </div>

      <Link
        href={`/wizard/trust-special-provisions?plan=${planId}`}
        className="block text-sm underline"
      >
        Next: Special Provisions →
      </Link>
    </main>
  );
}
