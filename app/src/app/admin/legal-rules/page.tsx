import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { US_STATES } from "@/lib/usStates";

// Directory of all 51 jurisdictions — each links to /admin/legal-rules/[state]
// for that state's structured rules + research notes. Was previously one
// flat page with every state's rules in a single table; that doesn't scale
// once real content exists for more than a couple of states (51 states x 4
// document types = up to 204 rows), and put unrelated states' rows next to
// each other with no natural grouping.
export default async function LegalRulesIndexPage() {
  const { supabase } = await requireAdmin();

  const [{ data: jurisdictions }, { data: rules }, { data: notes }] = await Promise.all([
    supabase.from("jurisdictions").select("id, state_code"),
    supabase.from("document_type_rules").select("jurisdiction_id, status"),
    supabase.from("state_research_notes").select("jurisdiction_id"),
  ]);

  const ruleCounts = new Map<string, { draft: number; approved: number }>();
  for (const rule of rules ?? []) {
    const entry = ruleCounts.get(rule.jurisdiction_id) ?? { draft: 0, approved: 0 };
    if (rule.status === "approved") entry.approved += 1;
    else if (rule.status === "draft") entry.draft += 1;
    ruleCounts.set(rule.jurisdiction_id, entry);
  }
  const noteCounts = new Map<string, number>();
  for (const note of notes ?? []) {
    noteCounts.set(note.jurisdiction_id, (noteCounts.get(note.jurisdiction_id) ?? 0) + 1);
  }

  const byCode = new Map((jurisdictions ?? []).map((j) => [j.state_code, j]));

  return (
    <main className="space-y-4 p-8">
      <div>
        <h1 className="text-xl font-semibold">Legal Rules</h1>
        <p className="text-sm text-gray-500">
          Per-state document requirements and research notes. Pick a state to view or edit its
          rules and notes.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {US_STATES.map((s) => {
          const jurisdiction = byCode.get(s.code);
          const counts = jurisdiction ? ruleCounts.get(jurisdiction.id) : undefined;
          const noteCount = jurisdiction ? (noteCounts.get(jurisdiction.id) ?? 0) : 0;
          return (
            <Link
              key={s.code}
              href={`/admin/legal-rules/${s.code}`}
              className="rounded border p-3 text-sm hover:bg-gray-50"
            >
              <p className="font-medium">{s.name}</p>
              <p className="text-xs text-gray-500">
                {counts?.approved ? `${counts.approved} approved` : "0 approved"}
                {counts?.draft ? `, ${counts.draft} draft` : ""}
                {noteCount ? " · notes" : ""}
              </p>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
