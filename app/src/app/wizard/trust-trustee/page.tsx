import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { TrustWizardStepper } from "@/components/trust-wizard-stepper";
import { TrusteeForm } from "./trustee-form";

type PartyRow = {
  role: string;
  parties: {
    first_name: string;
    last_name: string;
    address: string | null;
    relationship_label: string | null;
  } | null;
};

export default async function WizardTrustTrusteePage({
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

  const { data: roles } = document
    ? await supabase
        .from("document_party_roles")
        .select("role, parties(first_name, last_name, address, relationship_label)")
        .eq("document_id", document.id)
        .in("role", ["trustee_initial", "trustee_successor_primary", "trustee_successor_alternate"])
    : { data: null };

  const rolesTyped = (roles ?? []) as unknown as PartyRow[];
  const initial = rolesTyped.find((r) => r.role === "trustee_initial")?.parties;
  const successorPrimary = rolesTyped.find((r) => r.role === "trustee_successor_primary")?.parties;
  const successorAlternate = rolesTyped.find((r) => r.role === "trustee_successor_alternate")?.parties;
  const fullName = (p?: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";

  return (
    <main className="space-y-8 p-8">
      <TrustWizardStepper current="trustee" planId={planId} />

      <div>
        <Link href={`/wizard/trust-grantor?plan=${planId}`} className="text-muted text-sm underline">
          ← Back to grantor
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Trustee — Step 2</h1>
        <p className="text-muted text-sm">
          The initial trustee manages the trust while you&apos;re able to — often yourself, for a
          revocable living trust. Successor trustees take over if the initial trustee can no
          longer serve.
        </p>
      </div>

      <TrusteeForm
        planId={planId}
        defaultInitialName={fullName(initial)}
        defaultInitialAddress={initial?.address ?? ""}
        defaultSuccessorPrimaryName={fullName(successorPrimary)}
        defaultSuccessorPrimaryAddress={successorPrimary?.address ?? ""}
        defaultSuccessorPrimaryRelationship={successorPrimary?.relationship_label ?? ""}
        defaultSuccessorAlternateName={fullName(successorAlternate)}
        defaultSuccessorAlternateAddress={successorAlternate?.address ?? ""}
        defaultSuccessorAlternateRelationship={successorAlternate?.relationship_label ?? ""}
      />

      <Link href={`/wizard/trust-beneficiary?plan=${planId}`} className="block text-sm underline">
        Next: Beneficiaries →
      </Link>
    </main>
  );
}
