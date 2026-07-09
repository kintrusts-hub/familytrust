import { requireAdmin } from "@/lib/dal";
import { approveRule, retireRule } from "./actions";
import { CreateRuleForm } from "./rule-form";

type RuleRow = {
  id: string;
  document_type: string;
  witness_count: number | null;
  notarization_required: boolean | null;
  self_proving_affidavit_available: boolean | null;
  statutory_form_required: boolean | null;
  holographic_wills_allowed: boolean | null;
  minimum_age: number | null;
  rule_source_citation: string | null;
  rule_source_url: string | null;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  jurisdictions: { state_code: string } | null;
};

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  retired: "bg-gray-200 text-gray-700",
};

// Review screen for the counsel-reviewed legal ruleset (0001_init.sql's
// document_type_rules table). Only a status = 'approved' rule affects
// generated documents (lib/legalRules.ts) — everything here starts as
// 'draft' and does nothing until a reviewer explicitly approves it, and
// approving one rule retires whatever rule previously held that
// state + document type (actions.ts's approveRule).
export default async function LegalRulesPage() {
  const { supabase } = await requireAdmin();

  const { data: rules, error } = await supabase
    .from("document_type_rules")
    .select(
      "id, document_type, witness_count, notarization_required, self_proving_affidavit_available, statutory_form_required, holographic_wills_allowed, minimum_age, rule_source_citation, rule_source_url, status, reviewed_by, reviewed_at, jurisdictions(state_code)"
    )
    .order("status", { ascending: true })
    .order("document_type", { ascending: true });
  const rulesTyped = (rules ?? []) as unknown as RuleRow[];

  return (
    <main className="space-y-6 p-8">
      <div>
        <h1 className="brand-heading text-xl font-semibold">Legal Rules</h1>
        <p className="text-muted text-sm">
          Per-state document requirements (witness count, notarization, etc.) used by document
          generation. Only <strong>Last Will</strong>, <strong>Durable POA</strong>,{" "}
          <strong>Healthcare POA</strong>, and <strong>Advance Directive</strong> currently consult
          these rules — every other document type is still generic boilerplate regardless of what's
          entered here. A rule has no effect until its status is Approved.
        </p>
      </div>

      <CreateRuleForm />

      {error && <p className="text-sm text-red-600">{error.message}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2 pr-3">State</th>
              <th className="py-2 pr-3">Document type</th>
              <th className="py-2 pr-3">Witnesses</th>
              <th className="py-2 pr-3">Notary</th>
              <th className="py-2 pr-3">Self-proving</th>
              <th className="py-2 pr-3">Citation</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3">Reviewed by</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rulesTyped.map((rule) => (
              <tr key={rule.id} className="border-b align-top">
                <td className="py-2 pr-3">{rule.jurisdictions?.state_code ?? "—"}</td>
                <td className="py-2 pr-3">{rule.document_type}</td>
                <td className="py-2 pr-3">{rule.witness_count ?? "—"}</td>
                <td className="py-2 pr-3">{rule.notarization_required ? "Required" : "No"}</td>
                <td className="py-2 pr-3">{rule.self_proving_affidavit_available ? "Yes" : "No"}</td>
                <td className="py-2 pr-3 font-mono text-xs">
                  {rule.rule_source_url ? (
                    <a
                      href={rule.rule_source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      {rule.rule_source_citation ?? rule.rule_source_url}
                    </a>
                  ) : (
                    (rule.rule_source_citation ?? "—")
                  )}
                </td>
                <td className="py-2 pr-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase whitespace-nowrap ${STATUS_STYLES[rule.status] ?? "bg-gray-200 text-gray-700"}`}
                  >
                    {rule.status}
                  </span>
                </td>
                <td className="py-2 pr-3 text-xs">
                  {rule.reviewed_by ? (
                    <>
                      {rule.reviewed_by}
                      <br />
                      {rule.reviewed_at ? new Date(rule.reviewed_at).toLocaleDateString() : ""}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2">
                  {rule.status !== "approved" && (
                    <form action={approveRule} className="inline">
                      <input type="hidden" name="rule_id" value={rule.id} />
                      <button type="submit" className="text-xs text-green-700 underline">
                        Approve
                      </button>
                    </form>
                  )}
                  {rule.status !== "retired" && (
                    <form action={retireRule} className="ml-3 inline">
                      <input type="hidden" name="rule_id" value={rule.id} />
                      <button type="submit" className="text-xs text-red-600 underline">
                        Retire
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rulesTyped.length && !error && (
          <p className="text-muted mt-4 text-sm">No rules entered yet.</p>
        )}
      </div>
    </main>
  );
}
