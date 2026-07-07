import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { TrustWizardStepper } from "@/components/trust-wizard-stepper";
import { SpecialProvisionsForm } from "./special-provisions-form";
import type { TrustSpecialProvisionsAnswer } from "./actions";

export default async function WizardTrustSpecialProvisionsPage({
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

  const { data: response } = await supabase
    .from("intake_responses")
    .select("answer")
    .eq("plan_id", planId)
    .eq("question_key", "trust_special_provisions")
    .maybeSingle();
  const answer = (response?.answer as TrustSpecialProvisionsAnswer) ?? {};

  return (
    <main className="space-y-8 p-8">
      <TrustWizardStepper current="special-provisions" planId={planId} />

      <div>
        <Link href={`/wizard/trust-beneficiary?plan=${planId}`} className="text-muted text-sm underline">
          ← Back to beneficiaries
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">
          Special Provisions — Step 4
        </h1>
        <p className="text-muted text-sm">
          Choose how beneficiaries receive their share, and any optional protective clauses.
        </p>
      </div>

      <SpecialProvisionsForm
        planId={planId}
        defaultDistributionStyle={answer.distributionStyle ?? "outright"}
        defaultIncludeSpendthrift={answer.includeSpendthriftClause ?? false}
        defaultIncludeNoContest={answer.includeNoContestClause ?? false}
      />

      <Link href={`/wizard/trust-assets?plan=${planId}`} className="block text-sm underline">
        Next: Assets →
      </Link>
    </main>
  );
}
