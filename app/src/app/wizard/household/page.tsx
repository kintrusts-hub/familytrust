import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { WizardStepper } from "@/components/wizard-stepper";
import { getAvailableStates } from "@/lib/availableStates";
import { HouseholdForm, FamilyForm, AddChildForm, ChildrenList } from "./household-forms";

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

  const availableStates = await getAvailableStates(supabase, "wills_bundle");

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

  return (
    <main className="space-y-8 p-8">
      <WizardStepper current="household" planId={planId} />

      <div>
        <Link href="/dashboard" className="text-muted text-sm underline">
          ← Back to dashboard
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Household — Step 1</h1>
        <p className="text-muted text-sm">Tell us about you and your immediate family.</p>
      </div>

      <HouseholdForm
        planId={planId}
        defaultFullName={testator.fullName ?? ""}
        defaultAddress={testator.address ?? ""}
        defaultStateOfExecution={plan?.state_of_execution ?? availableStates[0]?.code ?? ""}
        availableStates={availableStates}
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
    </main>
  );
}
