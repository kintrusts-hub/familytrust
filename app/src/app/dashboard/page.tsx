import { verifySession } from "@/lib/dal";
import { startPlan } from "./actions";
import { DeletePlanButton } from "./delete-plan-button";
import { DocumentIcon } from "@/components/document-icons";
import { StatusBadge } from "@/components/status-badge";

// Document types with their own single-page wizard (as opposed to last_will,
// which spans the multi-step /wizard/household chain and keeps its own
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
};

export default async function DashboardPage() {
  const { user, supabase } = await verifySession();

  const { data: plans } = await supabase
    .from("plans")
    .select("id, plan_type, state_of_execution, status, documents(id, document_type, status)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <main className="space-y-4 p-8">
      <div className="mb-2">
        <h1 className="brand-heading text-xl font-semibold">Your plans</h1>
        <p className="text-muted break-words text-sm">{user.email}</p>
      </div>

      {!plans?.length && (
        <form action={startPlan} className="module-panel space-y-3 p-4">
          <p className="text-sm">You don&apos;t have a plan yet. Start your Wills bundle:</p>
          <label className="block text-sm">
            State of execution (2-letter code)
            <input
              name="state"
              defaultValue="IL"
              maxLength={2}
              className="field-input mt-1 w-24 uppercase"
            />
          </label>
          <button type="submit" className="btn-primary">
            Start my Wills bundle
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
              <span className="text-muted text-xs uppercase">{plan.status}</span>
              <DeletePlanButton planId={plan.id} />
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {plan.documents?.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center gap-3 rounded border p-3"
                style={{ borderColor: "var(--color-border)" }}
              >
                <span className="shrink-0" style={{ color: "var(--color-accent-secondary)" }}>
                  <DocumentIcon documentType={doc.document_type} className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {DOCUMENT_LABELS[doc.document_type] ?? doc.document_type.replaceAll("_", " ")}
                  </p>
                  <StatusBadge status={doc.status} />
                </div>
                {DOCUMENT_WIZARD_PATHS[doc.document_type] && (
                  <a
                    href={`${DOCUMENT_WIZARD_PATHS[doc.document_type]}?plan=${plan.id}`}
                    className="btn-secondary shrink-0 px-3 py-1 text-xs whitespace-nowrap"
                  >
                    Continue →
                  </a>
                )}
              </div>
            ))}
          </div>
          <a
            href={`/wizard/household?plan=${plan.id}`}
            className="btn-primary mt-4 inline-block px-4 py-2 text-sm"
          >
            Continue Questionnaire →
          </a>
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
