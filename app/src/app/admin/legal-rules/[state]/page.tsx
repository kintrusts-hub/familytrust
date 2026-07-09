import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { US_STATES } from "@/lib/usStates";
import { RULESET_DOCUMENT_TYPES } from "@/lib/documentTypeLabels";
import { approveRule, retireRule } from "../actions";
import { CreateRuleForm } from "../rule-form";
import { ResearchNotesForm } from "./notes-form";

type RuleRow = {
  id: string;
  document_type: string;
  witness_count: number | null;
  notarization_required: boolean | null;
  self_proving_affidavit_available: boolean | null;
  rule_source_citation: string | null;
  rule_source_url: string | null;
  status: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
};

type NoteRow = {
  document_type: string;
  notes: string;
  links: { url: string; label: string }[];
};

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-amber-100 text-amber-800",
  approved: "bg-green-100 text-green-800",
  retired: "bg-gray-200 text-gray-700",
};

export default async function StateLegalRulesPage({
  params,
}: {
  params: Promise<{ state: string }>;
}) {
  const { state: stateParam } = await params;
  const stateCode = stateParam.toUpperCase();
  const stateName = US_STATES.find((s) => s.code === stateCode)?.name ?? stateCode;
  const { supabase } = await requireAdmin();

  const { data: jurisdiction } = await supabase
    .from("jurisdictions")
    .select("id")
    .eq("state_code", stateCode)
    .maybeSingle();

  const [{ data: rules }, { data: notes }] = jurisdiction
    ? await Promise.all([
        supabase
          .from("document_type_rules")
          .select(
            "id, document_type, witness_count, notarization_required, self_proving_affidavit_available, rule_source_citation, rule_source_url, status, reviewed_by, reviewed_at"
          )
          .eq("jurisdiction_id", jurisdiction.id)
          .order("document_type", { ascending: true }),
        supabase
          .from("state_research_notes")
          .select("document_type, notes, links")
          .eq("jurisdiction_id", jurisdiction.id),
      ])
    : [{ data: [] }, { data: [] }];

  const rulesTyped = (rules ?? []) as unknown as RuleRow[];
  const notesByType = new Map(((notes ?? []) as unknown as NoteRow[]).map((n) => [n.document_type, n]));

  return (
    <main className="space-y-6 p-8">
      <div>
        <Link href="/admin/legal-rules" className="text-sm underline">
          ← All states
        </Link>
        <h1 className="mt-1 text-xl font-semibold">{stateName}</h1>
      </div>

      <CreateRuleForm stateCode={stateCode} />

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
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
        {!rulesTyped.length && <p className="mt-4 text-sm text-gray-500">No rules entered yet.</p>}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-medium">Research Notes</h2>
        {RULESET_DOCUMENT_TYPES.map((d) => {
          const note = notesByType.get(d.value);
          const linksText = (note?.links ?? []).map((l) => `${l.url} | ${l.label}`).join("\n");
          return (
            <ResearchNotesForm
              key={d.value}
              stateCode={stateCode}
              documentType={d.value}
              label={d.label}
              defaultNotes={note?.notes ?? ""}
              defaultLinks={linksText}
            />
          );
        })}
      </div>
    </main>
  );
}
