import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { TrustWizardStepper } from "@/components/trust-wizard-stepper";
import { getAvailableStates } from "@/lib/availableStates";
import { GrantorForm } from "./grantor-form";
import type { CoGrantorAnswer, GrantorAnswer } from "./actions";

export default async function WizardTrustGrantorPage({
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
    .select("state_of_execution, trust_structure")
    .eq("id", planId)
    .maybeSingle();
  const isJoint = plan?.trust_structure === "joint";

  const availableStates = await getAvailableStates(supabase, "trusts_bundle");

  const { data: grantorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "grantor")
    .maybeSingle();
  const grantor = (grantorResponse?.answer as GrantorAnswer) ?? {};

  const { data: coGrantorResponse } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "co_grantor")
    .maybeSingle();
  const coGrantor = (coGrantorResponse?.answer as CoGrantorAnswer) ?? {};

  return (
    <main className="space-y-8 p-8">
      <TrustWizardStepper current="grantor" planId={planId} />

      <div>
        <Link href="/dashboard" className="text-muted text-sm underline">
          ← Back to dashboard
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Grantor — Step 1</h1>
        <p className="text-muted text-sm">
          {isJoint
            ? "This is a joint trust — enter both spouses as co-grantors."
            : "Enter the grantor who is establishing this trust."}
        </p>
      </div>

      <GrantorForm
        planId={planId}
        isJoint={isJoint}
        defaultFullName={grantor.fullName ?? ""}
        defaultAddress={grantor.address ?? ""}
        defaultTrustName={grantor.trustName ?? ""}
        defaultCoFullName={coGrantor.fullName ?? ""}
        defaultCoAddress={coGrantor.address ?? ""}
        defaultStateOfExecution={plan?.state_of_execution ?? availableStates[0]?.code ?? ""}
        availableStates={availableStates}
      />

      <Link href={`/wizard/trust-trustee?plan=${planId}`} className="block text-sm underline">
        Next: Trustee →
      </Link>
    </main>
  );
}
