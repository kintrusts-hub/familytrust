import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { formatCompactCurrency } from "../analytics/format";
import { Pagination, PAGE_SIZE } from "../pagination";

// Email lives only in auth.users (profiles has no email column — see
// 0009_profile_names.sql), so this is the one admin page that needs the
// service-role client's Admin API (auth.admin.listUsers), same pattern
// invite-actions.ts already uses. requireAdmin() gates access before any of
// that runs.
//
// Search/role filtering and pagination happen in-memory (JS) rather than as
// a database query, unlike Orders/Plans — auth.users isn't a queryable
// PostgREST table, only reachable via listUsers, which doesn't support text
// search. Fine at "hundreds" of accounts (this fetches up to 1000 in one
// call regardless); would need a different approach — e.g. syncing email
// into profiles — if this ever needs to scale past that.
export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; role?: string; page?: string }>;
}) {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  const [{ data: userList }, { data: profiles }, { data: plans }, { data: orders }] = await Promise.all([
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from("profiles").select("id, first_name, last_name, role, support_code"),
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

  let rows = (userList?.users ?? [])
    .map((u) => {
      const profile = profileById.get(u.id);
      const userPlans = plansByUser.get(u.id) ?? [];
      return {
        id: u.id,
        email: u.email ?? "—",
        name: [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "—",
        role: profile?.role ?? "customer",
        supportCode: profile?.support_code ?? "",
        createdAt: u.created_at,
        planCount: userPlans.length,
        finalizedCount: userPlans.filter((p) => p.status === "finalized").length,
        totalSpentCents: spendByUser.get(u.id) ?? 0,
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (params.role) rows = rows.filter((r) => r.role === params.role);
  if (params.search) {
    const q = params.search.toLowerCase();
    rows = rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.supportCode.toLowerCase() === q
    );
  }

  const totalCount = rows.length;
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = params.search || params.role;

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Customers</h1>
      <p className="mb-6 text-sm text-gray-500">{totalCount} accounts.</p>

      <form className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="block">
          Search
          <input
            type="text"
            name="search"
            defaultValue={params.search ?? ""}
            placeholder="Name, email, or account ID"
            className="mt-1 block rounded border px-2 py-1.5"
          />
        </label>
        <label className="block">
          Role
          <select name="role" defaultValue={params.role ?? ""} className="mt-1 block rounded border px-2 py-1.5">
            <option value="">All</option>
            <option value="customer">Customer</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button type="submit" className="rounded bg-gray-900 px-3 py-1.5 text-white">
          Filter
        </button>
        {hasFilters && (
          <a href="/admin/customers" className="text-gray-500 underline">
            Clear
          </a>
        )}
      </form>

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
          {pageRows.map((row) => (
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

      {!pageRows.length && <p className="mt-4 text-sm text-gray-500">No customers match.</p>}

      <Pagination basePath="/admin/customers" searchParams={params} page={page} totalCount={totalCount} />
    </main>
  );
}
