import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { WizardStepper } from "@/components/wizard-stepper";
import { SpecialProvisionsForm } from "./special-provisions-form";
import type { SpecialProvisionsAnswer } from "./actions";

export default async function WizardSpecialProvisionsPage({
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
    .eq("question_key", "special_provisions")
    .maybeSingle();
  const answer = (response?.answer as SpecialProvisionsAnswer) ?? {};

  return (
    <main className="space-y-8 p-8">
      <WizardStepper current="special-provisions" planId={planId} />

      <div>
        <Link href={`/wizard/beneficiary?plan=${planId}`} className="text-muted text-sm underline">
          ← Back to beneficiaries
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">
          Special Provisions — Step 5
        </h1>
        <p className="text-muted text-sm">
          These are all optional — skip anything that doesn&apos;t apply to you. Nothing here is
          required to generate a draft.
        </p>
      </div>

      <SpecialProvisionsForm
        planId={planId}
        defaultPetCaretakerName={answer.petCaretakerName ?? ""}
        defaultPetCareInstructions={answer.petCareInstructions ?? ""}
        defaultIncludeNoContest={answer.includeNoContestClause ?? false}
        defaultIncludeDigitalAssets={answer.includeDigitalAssetsClause ?? false}
        defaultDisinheritedNames={answer.disinheritedNames ?? ""}
      />

      <Link href={`/wizard/review?plan=${planId}`} className="block text-sm underline">
        Next: Review →
      </Link>
    </main>
  );
}
