import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "../../analytics/format";

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireAdmin();
  const admin = createServiceRoleClient();

  const [{ data: user }, { data: profile }, { data: plans }, { data: orders }] = await Promise.all([
    admin.auth.admin.getUserById(id),
    admin.from("profiles").select("first_name, last_name, role, support_code").eq("id", id).maybeSingle(),
    admin
      .from("plans")
      .select("id, plan_type, state_of_execution, status, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
    admin
      .from("orders")
      .select("id, plan_id, bundle_type, amount_cents, status, paid_at, created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!user?.user) {
    return (
      <main className="p-8">
        <p className="text-sm text-red-600">Customer not found.</p>
        <Link href="/admin/customers" className="text-sm underline">
          ← Back to customers
        </Link>
      </main>
    );
  }

  const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "—";

  return (
    <main className="space-y-6 p-8">
      <div>
        <Link href="/admin/customers" className="text-sm underline">
          ← Back to customers
        </Link>
        <h1 className="mt-1 text-xl font-semibold">{name}</h1>
        <p className="text-sm text-gray-500">
          {user.user.email} · {profile?.role ?? "customer"} · joined{" "}
          {new Date(user.user.created_at).toLocaleDateString()}
          {profile?.support_code && ` · Account ID: ${profile.support_code}`}
        </p>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-medium">Plans</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2">Type</th>
              <th className="py-2">State</th>
              <th className="py-2">Status</th>
              <th className="py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {(plans ?? []).map((p) => (
              <tr key={p.id} className="border-b">
                <td className="py-2">{p.plan_type}</td>
                <td className="py-2">{p.state_of_execution}</td>
                <td className="py-2">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-2">{new Date(p.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!plans?.length && <p className="mt-2 text-sm text-gray-500">No plans.</p>}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium">Orders</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2">Bundle</th>
              <th className="py-2">Amount</th>
              <th className="py-2">Status</th>
              <th className="py-2">Paid</th>
              <th className="py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {(orders ?? []).map((o) => (
              <tr key={o.id} className="border-b">
                <td className="py-2">{o.bundle_type}</td>
                <td className="py-2">{formatCurrency(o.amount_cents)}</td>
                <td className="py-2">
                  <StatusBadge status={o.status} />
                </td>
                <td className="py-2">{o.paid_at ? new Date(o.paid_at).toLocaleDateString() : "—"}</td>
                <td className="py-2">{new Date(o.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders?.length && <p className="mt-2 text-sm text-gray-500">No orders.</p>}
      </section>
    </main>
  );
}
