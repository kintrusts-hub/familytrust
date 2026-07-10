import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { formatCurrency } from "../analytics/format";

type DocVersionRow = { version_number: number; status: string };
type DocRow = { id: string; document_type: string; document_versions: DocVersionRow[] };
type PlanRow = { id: string; user_id: string; plan_type: string; status: string; documents: DocRow[] };
type OrderRow = { id: string; user_id: string; plan_id: string | null; amount_cents: number; paid_at: string | null };

// Ops safety net for exactly the bug class that hit this app for real: a
// Stripe webhook signature mismatch left a paid order's plan stuck at
// "pending" (see chat history) with no PDF ever finalized, and it was only
// caught by manually querying the database. This surfaces that automatically
// instead of requiring a manual check every time.
export default async function DocumentHealthPage() {
  await requireAdmin();
  const admin = createServiceRoleClient();

  const [{ data: userList }, { data: profiles }, { data: orders }, { data: plans }] = await Promise.all([
    admin.auth.admin.listUsers({ perPage: 1000 }),
    admin.from("profiles").select("id, first_name, last_name"),
    admin.from("orders").select("id, user_id, plan_id, amount_cents, paid_at").eq("status", "paid"),
    admin
      .from("plans")
      .select("id, user_id, plan_type, status, documents(id, document_type, document_versions(version_number, status))")
      .eq("status", "finalized"),
  ]);

  const emailById = new Map((userList?.users ?? []).map((u) => [u.id, u.email]));
  const nameById = new Map(
    (profiles ?? []).map((p) => [p.id, [p.first_name, p.last_name].filter(Boolean).join(" ")])
  );
  const displayName = (userId: string) => nameById.get(userId) || emailById.get(userId) || userId.slice(0, 8);

  const finalizedPlanIds = new Set((plans ?? []).map((p) => p.id));
  const paidWithoutFinalizedPlan = ((orders ?? []) as OrderRow[]).filter(
    (o) => !o.plan_id || !finalizedPlanIds.has(o.plan_id)
  );

  const staleDocuments: { planId: string; userId: string; planType: string; documentType: string; issue: string }[] =
    [];
  for (const plan of (plans ?? []) as unknown as PlanRow[]) {
    for (const doc of plan.documents ?? []) {
      const versions = doc.document_versions ?? [];
      if (!versions.length) {
        staleDocuments.push({
          planId: plan.id,
          userId: plan.user_id,
          planType: plan.plan_type,
          documentType: doc.document_type,
          issue: "no versions generated at all",
        });
        continue;
      }
      const latest = versions.reduce((best, v) => (v.version_number > best.version_number ? v : best));
      if (latest.status !== "final") {
        staleDocuments.push({
          planId: plan.id,
          userId: plan.user_id,
          planType: plan.plan_type,
          documentType: doc.document_type,
          issue: `latest version is still "${latest.status}"`,
        });
      }
    }
  }

  const healthy = !paidWithoutFinalizedPlan.length && !staleDocuments.length;

  return (
    <main className="space-y-6 p-8">
      <div>
        <h1 className="mb-1 text-xl font-semibold">Document Health</h1>
        <p className="text-sm text-gray-500">
          Flags paid orders that never finalized and finalized plans with a document that isn&apos;t
          actually final — the exact failure mode a signature-mismatched Stripe webhook caused earlier
          (see git history).
        </p>
      </div>

      {healthy && (
        <p className="rounded bg-green-50 p-3 text-sm text-green-800">
          Everything checks out — no paid orders are missing a finalized plan, and every finalized
          plan&apos;s documents are all final.
        </p>
      )}

      <section>
        <h2 className="mb-2 text-sm font-medium">
          Paid orders without a finalized plan ({paidWithoutFinalizedPlan.length})
        </h2>
        {paidWithoutFinalizedPlan.length ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2">Customer</th>
                <th className="py-2">Amount</th>
                <th className="py-2">Paid</th>
                <th className="py-2">Plan</th>
              </tr>
            </thead>
            <tbody>
              {paidWithoutFinalizedPlan.map((o) => (
                <tr key={o.id} className="border-b">
                  <td className="py-2">
                    <Link href={`/admin/customers/${o.user_id}`} className="underline">
                      {displayName(o.user_id)}
                    </Link>
                  </td>
                  <td className="py-2">{formatCurrency(o.amount_cents)}</td>
                  <td className="py-2">{o.paid_at ? new Date(o.paid_at).toLocaleString() : "—"}</td>
                  <td className="py-2">{o.plan_id ?? "no plan linked"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-gray-500">None.</p>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium">
          Finalized plans with a non-final document ({staleDocuments.length})
        </h2>
        {staleDocuments.length ? (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2">Customer</th>
                <th className="py-2">Plan</th>
                <th className="py-2">Document</th>
                <th className="py-2">Issue</th>
              </tr>
            </thead>
            <tbody>
              {staleDocuments.map((d, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2">
                    <Link href={`/admin/customers/${d.userId}`} className="underline">
                      {displayName(d.userId)}
                    </Link>
                  </td>
                  <td className="py-2">{d.planType}</td>
                  <td className="py-2">{d.documentType}</td>
                  <td className="py-2 text-amber-700">{d.issue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-gray-500">None.</p>
        )}
      </section>
    </main>
  );
}
