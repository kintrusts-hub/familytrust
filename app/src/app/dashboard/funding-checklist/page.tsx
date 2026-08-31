import { verifySession } from "@/lib/dal";
import { ChecklistItem } from "./checklist-item";

export default async function FundingChecklistPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan: planId } = await searchParams;
  const { user, supabase } = await verifySession();

  let certificateDoc: { id: string; status: string } | null = null;
  if (planId) {
    const { data: plan } = await supabase
      .from("plans")
      .select("id, documents(id, document_type, status)")
      .eq("id", planId)
      .eq("user_id", user.id)
      .single();
    certificateDoc =
      plan?.documents?.find((d) => d.document_type === "certificate_of_trust") ?? null;
  }

  const backHref = planId ? `/dashboard?plan=${planId}` : "/dashboard";

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-8">
      <a href={backHref} className="text-sm text-muted">
        ← Back to dashboard
      </a>

      <div>
        <h1 className="brand-heading text-xl font-semibold">Your trust bundle is signed — what's next</h1>
        <p className="text-muted mt-1 text-sm">
          A revocable living trust only protects what's actually inside it. These are the steps to
          fund and finalize your plan. This isn't legal advice — if anything here doesn't match your
          situation, check with an attorney.
        </p>
      </div>

      <section className="module-panel space-y-1 p-4">
        <h2 className="brand-heading mb-2 font-medium">1. Store your originals</h2>
        <ChecklistItem>
          Keep the signed, notarized trust and pour-over will in a fireproof safe, safe deposit box,
          or with your attorney.
        </ChecklistItem>
        <ChecklistItem>Tell your successor trustee and executor where to find them.</ChecklistItem>
      </section>

      <section className="module-panel space-y-1 p-4">
        <h2 className="brand-heading mb-2 font-medium">2. Fund the trust — retitle your assets</h2>
        <ChecklistItem>
          Real estate: record a new deed transferring each property into the trust's name. (Use your
          bundle's deed template — it should be dated on or after your trust's signing date.)
        </ChecklistItem>
        <ChecklistItem>
          Bank &amp; brokerage accounts: contact each institution to retitle the account into the
          trust, or add the trust as beneficiary/TOD.
        </ChecklistItem>
        <ChecklistItem>
          Personal property (vehicles, valuables, business interests): use the Bill of Transfer in
          your bundle to move ownership into the trust.
        </ChecklistItem>
        <ChecklistItem>
          Retirement accounts &amp; life insurance: these generally stay in your name — update the
          beneficiary designation instead of retitling. Check with a financial advisor if unsure.
        </ChecklistItem>
      </section>

      <section className="module-panel space-y-1 p-4">
        <h2 className="brand-heading mb-2 font-medium">3. Share the right document — not the whole trust</h2>
        <ChecklistItem>
          Give banks, brokerages, and title companies your Certificate of Trust, not the full trust
          agreement — it proves the trust exists and who the trustee is, without disclosing private
          terms.
        </ChecklistItem>
        {certificateDoc?.status === "ready" && (
          <a
            href={`/api/documents/${certificateDoc.id}/download`}
            className="btn-secondary mt-1 inline-block px-3 py-1 text-xs"
          >
            Download your Certificate of Trust
          </a>
        )}
        <ChecklistItem>
          Give your successor trustee a copy of the full trust (or tell them exactly where to find
          it) — they can't act on your behalf without seeing it.
        </ChecklistItem>
        <ChecklistItem>
          You generally don't need to share the trust with beneficiaries now — most people wait until
          it's administered after death, though it's your choice.
        </ChecklistItem>
      </section>

      <section className="module-panel space-y-1 p-4">
        <h2 className="brand-heading mb-2 font-medium">4. Execute your pour-over will</h2>
        <ChecklistItem>
          Sign and notarize/witness it separately — it's your safety net for anything you forget to
          retitle.
        </ChecklistItem>
      </section>

      <section className="module-panel space-y-1 p-4">
        <h2 className="brand-heading mb-2 font-medium">5. Review annually or after major life events</h2>
        <ChecklistItem>
          New home, new account, marriage, divorce, birth — revisit your asset schedule and funding.
        </ChecklistItem>
      </section>
    </main>
  );
}
