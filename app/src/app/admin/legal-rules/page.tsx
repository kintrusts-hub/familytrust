import Link from "next/link";
import { requireAdminOrAttorney } from "@/lib/dal";
import { US_STATES } from "@/lib/usStates";
import { inviteAttorney } from "@/lib/invite-actions";
import { bulkApproveSafeDrafts } from "./actions";

// Directory of all 51 jurisdictions — each links to /admin/legal-rules/[state]
// for that state's structured rules + research notes. Was previously one
// flat page with every state's rules in a single table; that doesn't scale
// once real content exists for more than a couple of states (51 states x 4
// document types = up to 204 rows), and put unrelated states' rows next to
// each other with no natural grouping.
export default async function LegalRulesIndexPage() {
  const { supabase, isAdmin, attorney } = await requireAdminOrAttorney();

  // An admin sees every state, same as before. An attorney who isn't also
  // an admin only ever sees the states they're actually licensed in — the
  // per-state page enforces this too, but there's no reason to even list
  // (let alone link to) a state they can't act on.
  const visibleStates = isAdmin
    ? US_STATES
    : US_STATES.filter((s) => attorney?.licensedStates.includes(s.code));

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

      {isAdmin && (
        <div className="rounded border p-4">
          <h2 className="mb-1 font-medium">Bulk-approve safe drafts</h2>
          <p className="mb-3 text-sm text-gray-500">
            Admin-approves every draft rule that has a source URL, across every state and document
            type, in one action — same admin-source-verification path as the per-row &quot;Approve
            (admin, via source)&quot; button. A fixed list of rules that need an actual attorney
            judgment call (not just a URL check) is always skipped, no matter how this is run — those
            still require the per-row button on a state&apos;s page.
          </p>
          <form action={bulkApproveSafeDrafts}>
            <button type="submit" className="rounded bg-blue-700 px-3 py-2 text-sm text-white">
              Approve all safe drafts (every state)
            </button>
          </form>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {visibleStates.map((s) => {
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

      {isAdmin && (
        <div className="mt-8 rounded border p-4">
          <h2 className="mb-1 font-medium">Invite an attorney</h2>
          <p className="mb-3 text-sm text-gray-500">
            Sends an invite email. Set their bar number and licensed states here — the attorney
            doesn&apos;t enter these themselves, since the approval workflow trusts this to already
            be checked. Their account will only ever see the states listed below.
          </p>
          <form action={inviteAttorney} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                name="full_name"
                required
                placeholder="Full name"
                className="rounded border px-3 py-2 text-sm"
              />
              <input
                type="email"
                name="email"
                required
                placeholder="attorney@example.com"
                className="rounded border px-3 py-2 text-sm"
              />
              <input
                type="text"
                name="bar_number"
                required
                placeholder="Bar number"
                className="rounded border px-3 py-2 text-sm"
              />
            </div>
            <label className="block text-sm">
              Licensed states (ctrl/cmd-click to select more than one)
              <select
                name="licensed_states"
                multiple
                required
                size={8}
                className="mt-1 w-full rounded border px-3 py-2 text-sm"
              >
                {US_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="rounded bg-black px-3 py-2 text-sm text-white">
              Send invite
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
