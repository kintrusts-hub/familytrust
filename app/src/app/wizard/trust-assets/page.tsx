import Link from "next/link";
import { verifySession } from "@/lib/dal";
import { TrustWizardStepper } from "@/components/trust-wizard-stepper";
import { AddAssetForm, AssetsList } from "./assets-form";
import type { TrustAssetsAnswer } from "./actions";

export default async function WizardTrustAssetsPage({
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
    .eq("question_key", "trust_assets")
    .maybeSingle();
  const answer = (response?.answer as TrustAssetsAnswer) ?? {};

  return (
    <main className="space-y-8 p-8">
      <TrustWizardStepper current="assets" planId={planId} />

      <div>
        <Link
          href={`/wizard/trust-special-provisions?plan=${planId}`}
          className="text-muted text-sm underline"
        >
          ← Back to special provisions
        </Link>
        <h1 className="brand-heading mb-1 mt-2 text-xl font-semibold">Assets — Step 5</h1>
        <p className="text-muted text-sm">
          List the property you intend to fund into this trust. This describes your intent in the
          document — it doesn&apos;t retitle anything by itself; you&apos;ll still need to take the
          separate step of transferring each asset into the trust&apos;s name.
        </p>
      </div>

      <div className="space-y-3">
        <AddAssetForm planId={planId} />
        <AssetsList planId={planId} assets={answer.assets ?? []} />
      </div>

      <Link href={`/wizard/trust-review?plan=${planId}`} className="block text-sm underline">
        Next: Review →
      </Link>
    </main>
  );
}
