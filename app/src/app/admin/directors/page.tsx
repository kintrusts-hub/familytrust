import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "../analytics/format";
import { NewDirectorForm } from "./new-director-form";

export default async function DirectorsPage() {
  await requireAdmin();
  const admin = createServiceRoleClient();

  const [{ data: directors }, { data: partners }, { data: payouts }] = await Promise.all([
    admin
      .from("directors")
      .select("id, business_name, override_commission_percent, status, parent_director_id, created_at")
      .order("created_at", { ascending: false }),
    admin.from("channel_partners").select("id, director_id"),
    admin.from("director_commission_payouts").select("director_id, commission_cents, status"),
  ]);

  const partnerCountByDirector = new Map<string, number>();
  for (const p of partners ?? []) {
    if (!p.director_id) continue;
    partnerCountByDirector.set(p.director_id, (partnerCountByDirector.get(p.director_id) ?? 0) + 1);
  }

  const unpaidByDirector = new Map<string, number>();
  for (const payout of payouts ?? []) {
    if (payout.status !== "unpaid") continue;
    unpaidByDirector.set(payout.director_id, (unpaidByDirector.get(payout.director_id) ?? 0) + payout.commission_cents);
  }

  // "Team Lead" / "Program Lead" are tree-position labels, not stored roles
  // — a director with 1+ child directors (someone else's parent_director_id
  // pointing at them) is a Program Lead; everyone else is a Team Lead. See
  // assignParentDirector in ./actions.ts.
  const programLeadIds = new Set((directors ?? []).filter((d) => d.parent_director_id).map((d) => d.parent_director_id));
  const labelFor = (id: string) => (programLeadIds.has(id) ? "Program Lead" : "Team Lead");

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Directors</h1>
      <p className="mb-6 text-sm text-gray-500">
        Team Leads oversee a group of partners; Program Leads oversee a group of Team Leads. Both earn
        an override commission on their downline&apos;s referred sales — see each director&apos;s page to
        assign hierarchy.
      </p>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2">Business</th>
            <th className="py-2">Role</th>
            <th className="py-2">Override %</th>
            <th className="py-2">Status</th>
            <th className="py-2">Partners</th>
            <th className="py-2">Unpaid commission</th>
            <th className="py-2">Created</th>
          </tr>
        </thead>
        <tbody>
          {(directors ?? []).map((d) => (
            <tr key={d.id} className="border-b">
              <td className="py-2">
                <Link href={`/admin/directors/${d.id}`} className="underline">
                  {d.business_name}
                </Link>
              </td>
              <td className="py-2">{labelFor(d.id)}</td>
              <td className="py-2">{d.override_commission_percent}%</td>
              <td className="py-2">
                <StatusBadge status={d.status} />
              </td>
              <td className="py-2">{partnerCountByDirector.get(d.id) ?? 0}</td>
              <td className="py-2">{formatCurrency(unpaidByDirector.get(d.id) ?? 0)}</td>
              <td className="py-2">{new Date(d.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!directors?.length && <p className="mt-4 text-sm text-gray-500">No directors yet.</p>}

      <div className="mt-8 max-w-md">
        <NewDirectorForm />
      </div>
    </main>
  );
}
