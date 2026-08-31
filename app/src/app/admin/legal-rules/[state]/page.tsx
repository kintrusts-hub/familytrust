import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdminOrAttorney } from "@/lib/dal";
import { US_STATES } from "@/lib/usStates";
import { RULESET_DOCUMENT_TYPES } from "@/lib/documentTypeLabels";
import { approveRule, adminApproveRule, retireRule, bulkApproveSafeDrafts } from "../actions";
import { isBulkApproveEligible } from "../bulkApproveEligibility";
import { CreateRuleForm } from "../rule-form";
import { ResearchNotesForm } from "./notes-form";
import { CertificationForm } from "./certification-form";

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
  approved_via: string | null;
};

const APPROVAL_METHOD_LABELS: Record<string, string> = {
  attorney_certification: "attorney certified",
  admin_source_verification: "admin verified",
};

type NoteRow = {
  document_type: string;
  notes: string;
  links: { url: string; label: string }[];
};

type CertificationRow = {
  id: string;
  document_types: string[];
  letter_storage_key: string;
  signed_date: string;
  notes: string | null;
  attorneys: { full_name: string; bar_number: string } | null;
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
  const { supabase, isAdmin, attorney } = await requireAdminOrAttorney();

  // An attorney who isn't also a full admin can only open states they're
  // actually licensed in — RLS would return empty results for the rest
  // anyway, but redirecting avoids showing a confusing blank review screen
  // for a state they have no business looking at.
  if (!isAdmin && !attorney?.licensedStates.includes(stateCode)) {
    redirect("/admin/legal-rules");
  }

  const { data: jurisdiction } = await supabase
    .from("jurisdictions")
    .select("id")
    .eq("state_code", stateCode)
    .maybeSingle();

  const [{ data: rules }, { data: notes }, { data: certifications }] = jurisdiction
    ? await Promise.all([
        supabase
          .from("document_type_rules")
          .select(
            "id, document_type, witness_count, notarization_required, self_proving_affidavit_available, rule_source_citation, rule_source_url, status, reviewed_by, reviewed_at, approved_via"
          )
          .eq("jurisdiction_id", jurisdiction.id)
          .order("document_type", { ascending: true }),
        supabase
          .from("state_research_notes")
          .select("document_type, notes, links")
          .eq("jurisdiction_id", jurisdiction.id),
        supabase
          .from("rule_certifications")
          .select("id, document_types, letter_storage_key, signed_date, notes, attorneys(full_name, bar_number)")
          .eq("jurisdiction_id", jurisdiction.id)
          .order("signed_date", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const rulesTyped = (rules ?? []) as unknown as RuleRow[];
  const notesByType = new Map(((notes ?? []) as unknown as NoteRow[]).map((n) => [n.document_type, n]));
  const certificationsTyped = (certifications ?? []) as unknown as CertificationRow[];

  const certificationLinks = await Promise.all(
    certificationsTyped.map(async (cert) => {
      const { data: signed } = await supabase.storage
        .from("attorney-certifications")
        .createSignedUrl(cert.letter_storage_key, 60 * 10);
      return [cert.id, signed?.signedUrl ?? null] as const;
    })
  );
  const certificationUrlById = new Map(certificationLinks);

  return (
    <main className="space-y-6 p-8">
      <div>
        <Link href="/admin/legal-rules" className="text-sm underline">
          ← All states
        </Link>
        <h1 className="mt-1 text-xl font-semibold">{stateName}</h1>
      </div>

      <CreateRuleForm stateCode={stateCode} />

      {isAdmin && (
        <form action={bulkApproveSafeDrafts} className="flex items-center gap-3">
          <input type="hidden" name="state_code" value={stateCode} />
          <button type="submit" className="rounded bg-blue-700 px-3 py-2 text-sm text-white">
            Approve all safe drafts for {stateName}
          </button>
          <span className="text-xs text-gray-500">
            Skips any row flagged &quot;needs manual review&quot; below.
          </span>
        </form>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-sm">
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
                  {rule.status === "draft" && !isBulkApproveEligible(rule.document_type, stateCode) && (
                    <span className="mt-1 block text-[10px] text-amber-700">
                      needs manual review (excluded from bulk-approve)
                    </span>
                  )}
                </td>
                <td className="py-2 pr-3 text-xs">
                  {rule.reviewed_by ? (
                    <>
                      {rule.reviewed_by}
                      <br />
                      {rule.reviewed_at ? new Date(rule.reviewed_at).toLocaleDateString() : ""}
                      {rule.approved_via && (
                        <>
                          {" "}
                          <span className="text-gray-400">
                            ({APPROVAL_METHOD_LABELS[rule.approved_via] ?? rule.approved_via})
                          </span>
                        </>
                      )}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="py-2">
                  {rule.status !== "approved" &&
                    (() => {
                      const qualifying = certificationsTyped.filter((c) =>
                        c.document_types.includes(rule.document_type)
                      );
                      if (!qualifying.length) {
                        return (
                          <span className="text-xs text-gray-400">
                            Needs a certification covering this document type
                          </span>
                        );
                      }
                      return (
                        <form action={approveRule} className="inline-flex items-center gap-2">
                          <input type="hidden" name="rule_id" value={rule.id} />
                          <select
                            name="certification_id"
                            required
                            className="field-input py-0.5 text-xs"
                            defaultValue={qualifying[0].id}
                          >
                            {qualifying.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.attorneys?.full_name ?? "Attorney"} —{" "}
                                {new Date(c.signed_date).toLocaleDateString()}
                              </option>
                            ))}
                          </select>
                          <button type="submit" className="text-xs text-green-700 underline">
                            Approve
                          </button>
                        </form>
                      );
                    })()}
                  {isAdmin &&
                    rule.status !== "approved" &&
                    (rule.rule_source_url ? (
                      <form action={adminApproveRule} className="ml-3 inline">
                        <input type="hidden" name="rule_id" value={rule.id} />
                        <button
                          type="submit"
                          className="text-xs text-blue-700 underline"
                          title={`Approves directly against ${rule.rule_source_url}, no attorney certification`}
                        >
                          Approve (admin, via source)
                        </button>
                      </form>
                    ) : (
                      <span className="ml-3 text-xs text-gray-400">
                        Add a source URL to enable admin approval
                      </span>
                    ))}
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

      <div className="space-y-3">
        <h2 className="text-lg font-medium">Attorney Certifications</h2>
        {certificationsTyped.length > 0 ? (
          <ul className="space-y-2">
            {certificationsTyped.map((cert) => (
              <li key={cert.id} className="module-panel p-3 text-sm">
                <p className="font-medium">
                  {cert.attorneys?.full_name ?? "Attorney"}
                  {cert.attorneys?.bar_number ? ` (Bar #${cert.attorneys.bar_number})` : ""} — signed{" "}
                  {new Date(cert.signed_date).toLocaleDateString()}
                </p>
                <p className="text-muted text-xs">Covers: {cert.document_types.join(", ")}</p>
                {cert.notes && <p className="text-muted mt-1 text-xs">{cert.notes}</p>}
                {certificationUrlById.get(cert.id) && (
                  <a
                    href={certificationUrlById.get(cert.id)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs underline"
                  >
                    View signed letter
                  </a>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-sm">No certifications uploaded for {stateName} yet.</p>
        )}
        {attorney?.licensedStates.includes(stateCode) && <CertificationForm stateCode={stateCode} />}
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
