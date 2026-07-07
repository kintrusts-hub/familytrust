import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { WizardStepper } from "@/components/wizard-stepper";
import { GuardianForm } from "./guardian-form";

type PartyRow = {
  role: string;
  parties: {
    first_name: string;
    last_name: string;
    address: string | null;
    relationship_label: string | null;
  } | null;
};

export default async function WizardGuardianPage({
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
        .select("role, parties(first_name, last_name, address, relationship_label)")
        .eq("document_id", document.id)
        .in("role", ["guardian_primary", "guardian_alternate"])
    : { data: null };

  const rolesTyped = (roles ?? []) as unknown as PartyRow[];
  const primary = rolesTyped.find((r) => r.role === "guardian_primary")?.parties;
  const alternate = rolesTyped.find((r) => r.role === "guardian_alternate")?.parties;
  const fullName = (p?: { first_name: string; last_name: string } | null) =>
    p ? `${p.first_name} ${p.last_name}`.trim() : "";

  return (
    <main className="space-y-8 p-8">
      <WizardStepper current="guardian" planId={planId} />

      <div>
        <Link href={`/wizard/executor?plan=${planId}`} className="text-muted text-sm underline">
          ← Back to executor
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Guardian — Step 3</h1>
        <p className="text-muted text-sm">
          Who should raise your minor children if neither parent is able to? You can name a backup
          in case your first choice is unable or unwilling to serve. Skip this if you don&apos;t
          have minor children.
        </p>
      </div>

      <GuardianForm
        planId={planId}
        defaultPrimaryName={fullName(primary)}
        defaultPrimaryAddress={primary?.address ?? ""}
        defaultPrimaryRelationship={primary?.relationship_label ?? ""}
        defaultAlternateName={fullName(alternate)}
        defaultAlternateAddress={alternate?.address ?? ""}
        defaultAlternateRelationship={alternate?.relationship_label ?? ""}
      />

      <Link href={`/wizard/beneficiary?plan=${planId}`} className="block text-sm underline">
        Next: Beneficiaries →
      </Link>
    </main>
  );
}
