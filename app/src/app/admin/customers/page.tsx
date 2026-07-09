import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { formatCompactCurrency } from "../analytics/format";

// Email lives only in auth.users (profiles has no email column — see
// 0009_profile_names.sql), so this is the one admin page that needs the
// service-role client's Admin API (auth.admin.listUsers), same pattern
// invite-actions.ts already uses. requireAdmin() gates access before any of
// that runs.
export default async function CustomersPage() {
  await requireAdmin();
  const admin = createServiceRoleClient();

  const [{ data: userList }, { data: profiles }, { data: plans }, { data: orders }] = await Promise.all([
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from("profiles").select("id, first_name, last_name, role"),
    admin.from("plans").select("id, user_id, plan_type, status"),
    admin.from("orders").select("id, user_id, status, amount_cents"),
  ]);

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const plansByUser = new Map<string, typeof plans>();
  for (const p of plans ?? []) {
    const list = plansByUser.get(p.user_id) ?? [];
    list.push(p);
    plansByUser.set(p.user_id, list);
  }
  const spendByUser = new Map<string, number>();
  for (const o of orders ?? []) {
    if (o.status !== "paid") continue;
    spendByUser.set(o.user_id, (spendByUser.get(o.user_id) ?? 0) + o.amount_cents);
  }

  const rows = (userList?.users ?? [])
    .map((u) => {
      const profile = profileById.get(u.id);
      const userPlans = plansByUser.get(u.id) ?? [];
      return {
        id: u.id,
        email: u.email ?? "—",
        name: [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "—",
        role: profile?.role ?? "customer",
        createdAt: u.created_at,
        planCount: userPlans.length,
        finalizedCount: userPlans.filter((p) => p.status === "finalized").length,
        totalSpentCents: spendByUser.get(u.id) ?? 0,
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Customers</h1>
      <p className="mb-6 text-sm text-gray-500">{rows.length} accounts.</p>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2">Name</th>
            <th className="py-2">Email</th>
            <th className="py-2">Role</th>
            <th className="py-2">Plans</th>
            <th className="py-2">Total spent</th>
            <th className="py-2">Signed up</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b">
              <td className="py-2">
                <Link href={`/admin/customers/${row.id}`} className="underline">
                  {row.name}
                </Link>
              </td>
              <td className="py-2">{row.email}</td>
              <td className="py-2">{row.role}</td>
              <td className="py-2">
                {row.planCount} {row.finalizedCount > 0 && `(${row.finalizedCount} finalized)`}
              </td>
              <td className="py-2">{formatCompactCurrency(row.totalSpentCents)}</td>
              <td className="py-2">{new Date(row.createdAt).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!rows.length && <p className="mt-4 text-sm text-gray-500">No customers yet.</p>}
    </main>
  );
}
