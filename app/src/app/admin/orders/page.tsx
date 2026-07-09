import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "../analytics/format";

// Checkout session IDs are prefixed cs_test_/cs_live_, so the correct Stripe
// dashboard URL (with or without the /test/ segment) can be derived from the
// ID itself rather than guessing the account's current mode.
function stripeSessionUrl(sessionId: string): string {
  const isTest = sessionId.startsWith("cs_test_");
  return `https://dashboard.stripe.com/${isTest ? "test/" : ""}checkout/sessions/${sessionId}`;
}

export default async function OrdersPage() {
  await requireAdmin();
  const admin = createServiceRoleClient();

  const [{ data: userList }, { data: profiles }, { data: orders }] = await Promise.all([
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from("profiles").select("id, first_name, last_name"),
    admin
      .from("orders")
      .select(
        "id, user_id, plan_id, bundle_type, amount_cents, status, stripe_checkout_session_id, partner_plan_id, paid_at, created_at"
      )
      .order("created_at", { ascending: false }),
  ]);

  const emailById = new Map((userList?.users ?? []).map((u) => [u.id, u.email]));
  const nameById = new Map(
    (profiles ?? []).map((p) => [p.id, [p.first_name, p.last_name].filter(Boolean).join(" ")])
  );

  const rows = orders ?? [];
  const totalPaidCents = rows.filter((o) => o.status === "paid").reduce((s, o) => s + o.amount_cents, 0);
  const pendingCount = rows.filter((o) => o.status === "pending").length;

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Orders</h1>
      <p className="mb-6 text-sm text-gray-500">
        {rows.length} orders · {formatCurrency(totalPaidCents)} paid · {pendingCount} pending (started
        checkout, never completed)
      </p>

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

      {!rows.length && <p className="mt-4 text-sm text-gray-500">No orders yet.</p>}
    </main>
  );
}
