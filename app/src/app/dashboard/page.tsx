import { verifySession } from "@/lib/dal";
import { startPlan } from "./actions";
import { inviteHouseholdMember } from "@/lib/invite-actions";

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

  const { data: membership } = await supabase
    .from("household_members")
    .select("household_id, role")
    .eq("user_id", user.id)
    .maybeSingle();

  const { count: householdSize } = membership
    ? await supabase
        .from("household_members")
        .select("user_id", { count: "exact", head: true })
        .eq("household_id", membership.household_id)
    : { count: null };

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
            <span className="text-muted text-xs uppercase">{plan.status}</span>
          </div>
          <ul className="space-y-2 text-sm">
            {plan.documents?.map((doc) => (
              <li key={doc.id} className="flex items-center justify-between gap-3">
                <span>{DOCUMENT_LABELS[doc.document_type] ?? doc.document_type.replaceAll("_", " ")}</span>
                <span className="flex items-center gap-3">
                  <span className="text-muted text-xs uppercase">{doc.status}</span>
                  {DOCUMENT_WIZARD_PATHS[doc.document_type] && (
                    <a
                      href={`${DOCUMENT_WIZARD_PATHS[doc.document_type]}?plan=${plan.id}`}
                      className="btn-secondary px-3 py-1 text-xs whitespace-nowrap"
                    >
                      Continue →
                    </a>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <a
            href={`/wizard/household?plan=${plan.id}`}
            className="btn-primary mt-4 inline-block px-4 py-2 text-sm"
          >
            Continue Questionnaire →
          </a>
        </div>
      ))}

      <div className="module-panel p-4">
        <h2 className="brand-heading mb-1 font-medium">Household</h2>
        <p className="text-muted mb-3 text-sm">
          {membership
            ? `You're the ${membership.role} of a household with ${householdSize ?? 1} member(s).`
            : "You're not linked to a household yet — inviting someone below creates one."}
        </p>
        <form action={inviteHouseholdMember} className="flex gap-2">
          <input
            type="email"
            name="email"
            required
            placeholder="spouse@example.com"
            className="field-input flex-1 text-sm"
          />
          <button type="submit" className="btn-primary text-sm">
            Invite
          </button>
        </form>
      </div>
    </main>
  );
}
