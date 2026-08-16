import { verifySession } from "@/lib/dal";
import { startPlan, startTrustPlan } from "./actions";
import { DeletePlanButton } from "./delete-plan-button";
import { CheckoutButton } from "./checkout-button";
import { DocumentIcon } from "@/components/document-icons";
import { StatusBadge } from "@/components/status-badge";
import { BUNDLE_PRICE_CENTS, BUNDLE_COUPLE_PRICE_CENTS } from "@/lib/stripe";
import { findPartnerPlanId } from "@/lib/householdPricing";
import { getAvailableStates } from "@/lib/availableStates";

const formatPrice = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "usd" }).format(cents / 100);

// Document types with their own single-page wizard (as opposed to last_will/
// rlt, which each span their own multi-step wizard chain and keep their own
// "Continue questionnaire" link below).
const DOCUMENT_WIZARD_PATHS: Record<string, string> = {
  durable_poa: "/wizard/poa",
  hipaa_authorization: "/wizard/hipaa",
  healthcare_poa: "/wizard/healthcare-poa",
  advance_directive: "/wizard/advance-directive",
};

const DOCUMENT_LABELS: Record<string, string> = {
  last_will: "Last Will and Testament",
  durable_poa: "Durable Power of Attorney",
  healthcare_poa: "Healthcare Power of Attorney",
  advance_directive: "Advance Directive",
  hipaa_authorization: "HIPAA Authorization",
  rlt: "Revocable Living Trust",
  pour_over_will: "Pour-Over Will",
  certificate_of_trust: "Certificate of Trust",
  personal_property_assignment: "Bill of Transfer",
};

// Each bundle's multi-step wizard chain has a different entry point.
const BUNDLE_QUESTIONNAIRE_PATHS: Record<string, string> = {
  wills_bundle: "/wizard/household",
  trusts_bundle: "/wizard/trust-grantor",
};

// Documents without their own entry in DOCUMENT_WIZARD_PATHS (last_will, rlt,
// pour_over_will, certificate_of_trust) are edited via their bundle's shared
// wizard chain rather than a page of their own — their per-card action links
// to that bundle's review step instead of a document-specific page.
const BUNDLE_REVIEW_PATHS: Record<string, string> = {
  wills_bundle: "/wizard/review",
  trusts_bundle: "/wizard/trust-review",
};

function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 4v11m0 0l-4-4m4 4l4-4" />
      <path d="M5 19h14" />
    </svg>
  );
}

type DocumentVersionRow = { pdf_storage_key: string | null; version_number: number };

export default async function DashboardPage() {
  const { user, supabase } = await verifySession();

  const { data: profile } = await supabase
    .from("profiles")
    .select("first_name")
    .eq("id", user.id)
    .single();
  const firstName = profile?.first_name ?? "";

  const { data: plans } = await supabase
    .from("plans")
    .select(
      "id, plan_type, state_of_execution, status, household_id, user_id, documents(id, document_type, status, document_versions(pdf_storage_key, version_number))"
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const hasWillsPlan = plans?.some((p) => p.plan_type === "wills_bundle") ?? false;
  const hasTrustsPlan = plans?.some((p) => p.plan_type === "trusts_bundle") ?? false;

  const [willsStates, trustsStates] = await Promise.all([
    !hasWillsPlan ? getAvailableStates(supabase, "wills_bundle") : Promise.resolve([]),
    !hasTrustsPlan ? getAvailableStates(supabase, "trusts_bundle") : Promise.resolve([]),
  ]);

  const partnerPlanIds = new Map<string, string | null>();
  await Promise.all(
    (plans ?? [])
      .filter((p) => p.status !== "finalized")
      .map(async (p) => {
        partnerPlanIds.set(p.id, await findPartnerPlanId(supabase, p));
      })
  );

  const readyDocs = (plans ?? []).flatMap((p) => p.documents ?? []).filter((d) => d.status === "ready");
  const downloadUrls = new Map<string, string>();
  await Promise.all(
    readyDocs.map(async (doc) => {
      const versions = (doc.document_versions ?? []) as unknown as DocumentVersionRow[];
      const latest = versions.reduce<DocumentVersionRow | null>(
        (best, v) => (!best || v.version_number > best.version_number ? v : best),
        null
      );
      if (!latest?.pdf_storage_key) return;
      const { data: signed } = await supabase.storage
        .from("documents")
        .createSignedUrl(latest.pdf_storage_key, 60 * 10);
      if (signed?.signedUrl) downloadUrls.set(doc.id, signed.signedUrl);
    })
  );

  // Distinguishes each bundle's "core" document(s) — generated together by
  // its own multi-step questionnaire (the Last Will alone for Wills; the
  // RLT + pour-over will + Certificate of Trust + Bill of Transfer for
  // Trusts) — from the four individual, single-page-wizard documents
  // (POA, Healthcare POA, Advance Directive, HIPAA) every bundle also
  // includes, so the dashboard reads as "here's your actual will/trust"
  // plus "here are your other documents" instead of one undifferentiated
  // grid of equal-weight cards.
  function renderDocCard(
    doc: { id: string; document_type: string; status: string },
    plan: { id: string; plan_type: string },
    variant: "hero" | "default" = "default"
  ) {
    const isHero = variant === "hero";
    return (
      <div
        key={doc.id}
        className={`flex items-center gap-3 rounded border ${isHero ? "p-5" : "p-3"}`}
        style={{ borderColor: "var(--color-border)" }}
      >
        <span className="shrink-0" style={{ color: "var(--color-accent-secondary)" }}>
          <DocumentIcon documentType={doc.document_type} className={isHero ? "h-10 w-10" : "h-6 w-6"} />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`truncate font-medium ${isHero ? "text-base" : "text-sm"}`}>
            {DOCUMENT_LABELS[doc.document_type] ?? doc.document_type.replaceAll("_", " ")}
          </p>
          <StatusBadge status={doc.status} />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {downloadUrls.has(doc.id) && (
            <a
              href={downloadUrls.get(doc.id)}
              className="btn-secondary p-1.5"
              title="Download PDF"
              aria-label={`Download ${DOCUMENT_LABELS[doc.document_type] ?? doc.document_type}`}
            >
              <DownloadIcon className="h-4 w-4" />
            </a>
          )}
          {DOCUMENT_WIZARD_PATHS[doc.document_type] ? (
            <a
              href={`${DOCUMENT_WIZARD_PATHS[doc.document_type]}?plan=${plan.id}`}
              className="btn-secondary px-3 py-1 text-xs whitespace-nowrap"
            >
              Continue →
            </a>
          ) : (
            BUNDLE_REVIEW_PATHS[plan.plan_type] && (
              <a
                href={`${BUNDLE_REVIEW_PATHS[plan.plan_type]}?plan=${plan.id}`}
                className="btn-secondary px-3 py-1 text-xs whitespace-nowrap"
              >
                Review →
              </a>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <main className="space-y-4 p-8">
      <div className="mb-2">
        <h1 className="brand-heading text-xl font-semibold">
          Welcome{firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="text-muted break-words text-sm">{user.email}</p>
      </div>

      {!hasWillsPlan && (
        <form action={startPlan} className="module-panel space-y-3 p-4">
          <p className="text-sm">Start your Wills bundle:</p>
          {willsStates.length > 0 ? (
            <label className="block text-sm">
              State of execution
              <select name="state" defaultValue={willsStates[0].code} className="field-input mt-1 w-full">
                {willsStates.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-muted text-sm">
              The Wills bundle isn&apos;t available in any state yet — check back soon.
            </p>
          )}
          <button type="submit" className="btn-primary" disabled={willsStates.length === 0}>
            Start my Wills bundle
          </button>
        </form>
      )}

      {!hasTrustsPlan && (
        <form action={startTrustPlan} className="module-panel space-y-3 p-4">
          <p className="text-sm">
            Start your Trusts bundle (Revocable Living Trust, pour-over will, Certificate of
            Trust):
          </p>
          {trustsStates.length > 0 ? (
            <label className="block text-sm">
              State of execution
              <select name="state" defaultValue={trustsStates[0].code} className="field-input mt-1 w-full">
                {trustsStates.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-muted text-sm">
              The Trusts bundle isn&apos;t available in any state yet — check back soon.
            </p>
          )}
          <button type="submit" className="btn-primary" disabled={trustsStates.length === 0}>
            Start my Trusts bundle
          </button>
        </form>
      )}

      {plans?.map((plan) => (
        <div key={plan.id} className="module-panel p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="brand-heading font-medium">
              {plan.plan_type === "wills_bundle" ? "Wills bundle" : "Trusts bundle"} —{" "}
              {plan.state_of_execution}
            </h2>
            <span className="flex items-center gap-3">
              <StatusBadge status={plan.status} />
              <DeletePlanButton planId={plan.id} />
            </span>
          </div>
          {(() => {
            const allDocs = plan.documents ?? [];
            const coreDocs = allDocs.filter((d) => !DOCUMENT_WIZARD_PATHS[d.document_type]);
            const individualDocs = allDocs.filter((d) => DOCUMENT_WIZARD_PATHS[d.document_type]);
            const isWills = plan.plan_type === "wills_bundle";

            return (
              <div className="space-y-4">
                {coreDocs.length > 0 && (
                  <div>
                    {!isWills && (
                      <p className="text-muted mb-2 text-xs font-semibold tracking-wide uppercase">
                        Your trust documents
                      </p>
                    )}
                    <a
                      href={`${BUNDLE_QUESTIONNAIRE_PATHS[plan.plan_type] ?? "/wizard/household"}?plan=${plan.id}`}
                      className="btn-primary mb-3 inline-block px-4 py-2 text-sm"
                    >
                      Continue Questionnaire →
                    </a>
                    <div className={isWills ? "space-y-3" : "grid grid-cols-1 gap-3 sm:grid-cols-2"}>
                      {coreDocs.map((doc) => renderDocCard(doc, plan, isWills ? "hero" : "default"))}
                    </div>
                  </div>
                )}

                {individualDocs.length > 0 && (
                  <div>
                    <p className="text-muted mb-2 text-xs font-semibold tracking-wide uppercase">
                      Individual documents
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {individualDocs.map((doc) => renderDocCard(doc, plan, "default"))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {plan.status === "finalized" ? (
            <p className="text-muted mt-4 text-sm">
              Paid — final, watermark-free documents are ready to download above.
            </p>
          ) : (
            (() => {
              const isCouple = Boolean(partnerPlanIds.get(plan.id));
              const cents = isCouple
                ? BUNDLE_COUPLE_PRICE_CENTS[plan.plan_type]
                : BUNDLE_PRICE_CENTS[plan.plan_type];
              if (!cents) return null;
              const label = isCouple
                ? `Unlock final documents for both of you — ${formatPrice(cents)}`
                : `Unlock final documents — ${formatPrice(cents)}`;
              return <CheckoutButton planId={plan.id} label={label} />;
            })()
          )}
        </div>
      ))}

      <div className="module-panel flex items-center justify-between p-4">
        <div>
          <h2 className="brand-heading mb-1 font-medium">Household</h2>
          <p className="text-muted text-sm">Manage your household and invite a spouse from Settings.</p>
        </div>
        <a href="/settings" className="btn-secondary text-sm whitespace-nowrap">
          Go to Settings →
        </a>
      </div>
    </main>
  );
}
