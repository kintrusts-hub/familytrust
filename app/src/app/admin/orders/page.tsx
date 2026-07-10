import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "../analytics/format";
import { Pagination, PAGE_SIZE } from "../pagination";

// Checkout session IDs are prefixed cs_test_/cs_live_, so the correct Stripe
// dashboard URL (with or without the /test/ segment) can be derived from the
// ID itself rather than guessing the account's current mode.
function stripeSessionUrl(sessionId: string): string {
  const isTest = sessionId.startsWith("cs_test_");
  return `https://dashboard.stripe.com/${isTest ? "test/" : ""}checkout/sessions/${sessionId}`;
}

const ORDER_STATUSES = ["pending", "paid", "failed", "refunded"];
const BUNDLE_TYPES = ["wills_bundle", "trusts_bundle"];

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; bundle?: string; from?: string; to?: string; page?: string }>;
}) {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  // Summary line always reflects the whole table, not just the current
  // filtered/paginated page — a lightweight separate query rather than
  // computing it from the (possibly filtered) rows below.
  const summaryPromise = admin.from("orders").select("status, amount_cents");

  let query = admin
    .from("orders")
    .select(
      "id, user_id, plan_id, bundle_type, amount_cents, status, stripe_checkout_session_id, partner_plan_id, paid_at, created_at",
      { count: "exact" }
    );
  if (params.status) query = query.eq("status", params.status);
  if (params.bundle) query = query.eq("bundle_type", params.bundle);
  if (params.from) query = query.gte("created_at", params.from);
  if (params.to) query = query.lte("created_at", `${params.to}T23:59:59`);
  query = query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const [{ data: userList }, { data: profiles }, { data: allOrders }, { data: orders, count }] = await Promise.all([
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from("profiles").select("id, first_name, last_name"),
    summaryPromise,
    query,
  ]);

  const emailById = new Map((userList?.users ?? []).map((u) => [u.id, u.email]));
  const nameById = new Map(
    (profiles ?? []).map((p) => [p.id, [p.first_name, p.last_name].filter(Boolean).join(" ")])
  );

  const totalPaidCents = (allOrders ?? [])
    .filter((o) => o.status === "paid")
    .reduce((s, o) => s + o.amount_cents, 0);
  const pendingCount = (allOrders ?? []).filter((o) => o.status === "pending").length;

  const rows = orders ?? [];
  const hasFilters = params.status || params.bundle || params.from || params.to;

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Orders</h1>
      <p className="mb-6 text-sm text-gray-500">
        {(allOrders ?? []).length} orders · {formatCurrency(totalPaidCents)} paid · {pendingCount} pending
        (started checkout, never completed)
      </p>

      <form className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="block">
          Status
          <select name="status" defaultValue={params.status ?? ""} className="mt-1 block rounded border px-2 py-1.5">
            <option value="">All</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Bundle
          <select name="bundle" defaultValue={params.bundle ?? ""} className="mt-1 block rounded border px-2 py-1.5">
            <option value="">All</option>
            {BUNDLE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === "wills_bundle" ? "Wills" : "Trusts"}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          From
          <input type="date" name="from" defaultValue={params.from ?? ""} className="mt-1 block rounded border px-2 py-1.5" />
        </label>
        <label className="block">
          To
          <input type="date" name="to" defaultValue={params.to ?? ""} className="mt-1 block rounded border px-2 py-1.5" />
        </label>
        <button type="submit" className="rounded bg-gray-900 px-3 py-1.5 text-white">
          Filter
        </button>
        {hasFilters && (
          <a href="/admin/orders" className="text-gray-500 underline">
            Clear
          </a>
        )}
      </form>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2">Customer</th>
            <th className="py-2">Bundle</th>
            <th className="py-2">Amount</th>
            <th className="py-2">Status</th>
            <th className="py-2">Couple</th>
            <th className="py-2">Created</th>
            <th className="py-2">Paid</th>
            <th className="py-2">Stripe</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o.id} className="border-b">
              <td className="py-2">
                {o.user_id ? (
                  <Link href={`/admin/customers/${o.user_id}`} className="underline">
                    {nameById.get(o.user_id) || emailById.get(o.user_id) || o.user_id.slice(0, 8)}
                  </Link>
                ) : (
                  <span className="text-gray-400">— (no user)</span>
                )}
              </td>
              <td className="py-2">{o.bundle_type}</td>
              <td className="py-2">{formatCurrency(o.amount_cents)}</td>
              <td className="py-2">
                <StatusBadge status={o.status} />
              </td>
              <td className="py-2">{o.partner_plan_id ? "Yes" : "No"}</td>
              <td className="py-2">{new Date(o.created_at).toLocaleDateString()}</td>
              <td className="py-2">{o.paid_at ? new Date(o.paid_at).toLocaleDateString() : "—"}</td>
              <td className="py-2">
                {o.stripe_checkout_session_id ? (
                  <a
                    href={stripeSessionUrl(o.stripe_checkout_session_id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    View →
                  </a>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {!rows.length && <p className="mt-4 text-sm text-gray-500">No orders match.</p>}

      <Pagination basePath="/admin/orders" searchParams={params} page={page} totalCount={count ?? 0} />
    </main>
  );
}
