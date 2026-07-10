import { requireAdmin } from "@/lib/dal";
import { formatCompactCurrency, formatCompactNumber, formatCurrency, formatMonthLabel } from "./format";
import { AnalyticsStyles, StatCard, HorizontalBarChart, VerticalBarChart, Legend } from "./charts";

const PLAN_STATUS_ORDER = ["not_started", "in_progress", "ready", "finalized"] as const;
const PLAN_STATUS_LABELS: Record<string, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  ready: "Ready",
  finalized: "Finalized (paid)",
};
const FUNNEL_COLORS = ["var(--funnel-1)", "var(--funnel-2)", "var(--funnel-3)", "var(--funnel-4)"];

const BUNDLE_LABELS: Record<string, string> = {
  wills_bundle: "Wills",
  trusts_bundle: "Trusts",
};

function monthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // "YYYY-MM"
}

// Last N calendar months including the current one, oldest first — so a
// month with zero activity still renders as a zero-height bar instead of
// being skipped (skipping would make the x-axis lie about spacing).
function lastNMonthKeys(n: number): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return keys;
}

const MONTH_RANGE_OPTIONS = [3, 6, 12] as const;

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ months?: string }>;
}) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const monthsRequested = Number(params.months);
  const monthRange = MONTH_RANGE_OPTIONS.includes(monthsRequested as (typeof MONTH_RANGE_OPTIONS)[number])
    ? monthsRequested
    : 6;

  const [{ data: profiles }, { data: plans }, { data: orders }] = await Promise.all([
    supabase.from("profiles").select("id, created_at"),
    supabase.from("plans").select("id, plan_type, status, state_of_execution, created_at"),
    supabase.from("orders").select("id, status, amount_cents, paid_at, bundle_type, partner_plan_id, created_at"),
  ]);

  const allPlans = plans ?? [];
  const allOrders = orders ?? [];
  const paidOrders = allOrders.filter((o) => o.status === "paid");

  const totalUsers = profiles?.length ?? 0;
  const totalPlans = allPlans.length;
  const totalRevenueCents = paidOrders.reduce((sum, o) => sum + o.amount_cents, 0);
  const paidOrderCount = paidOrders.length;
  const finalizedPlans = allPlans.filter((p) => p.status === "finalized").length;
  const conversionRate = totalPlans > 0 ? (finalizedPlans / totalPlans) * 100 : 0;
  const avgOrderValueCents = paidOrderCount > 0 ? totalRevenueCents / paidOrderCount : 0;

  const months = lastNMonthKeys(monthRange);

  const revenueByMonth = new Map<string, number>(months.map((m) => [m, 0]));
  for (const o of paidOrders) {
    if (!o.paid_at) continue;
    const key = monthKey(o.paid_at);
    if (revenueByMonth.has(key)) revenueByMonth.set(key, (revenueByMonth.get(key) ?? 0) + o.amount_cents);
  }

  const usersByMonth = new Map<string, number>(months.map((m) => [m, 0]));
  for (const p of profiles ?? []) {
    const key = monthKey(p.created_at);
    if (usersByMonth.has(key)) usersByMonth.set(key, (usersByMonth.get(key) ?? 0) + 1);
  }

  const plansByStatus = PLAN_STATUS_ORDER.map((status, i) => ({
    label: PLAN_STATUS_LABELS[status],
    value: allPlans.filter((p) => p.status === status).length,
    color: FUNNEL_COLORS[i],
  }));

  const bundleTypes = ["wills_bundle", "trusts_bundle"];
  const revenueByBundle = bundleTypes.map((type, i) => ({
    label: BUNDLE_LABELS[type],
    value: paidOrders.filter((o) => o.bundle_type === type).reduce((sum, o) => sum + o.amount_cents, 0),
    color: i === 0 ? "var(--series-blue)" : "var(--series-aqua)",
  }));

  const stateCounts = new Map<string, number>();
  for (const p of allPlans) {
    stateCounts.set(p.state_of_execution, (stateCounts.get(p.state_of_execution) ?? 0) + 1);
  }
  const plansByState = [...stateCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([state, count]) => ({ label: state, value: count }));

  const coupleOrders = paidOrders.filter((o) => o.partner_plan_id);
  const individualOrders = paidOrders.filter((o) => !o.partner_plan_id);
  const orderTypeSplit = [
    { label: "Individual", value: individualOrders.length, color: "var(--series-blue)" },
    { label: "Couple", value: coupleOrders.length, color: "var(--series-aqua)" },
  ];

  return (
    <main className="space-y-6 p-8">
      <AnalyticsStyles />
      <div>
        <h1 className="text-xl font-semibold">Analytics</h1>
        <p className="text-sm text-gray-500">
          Live from the database. Stripe is currently in test mode, so revenue figures reflect test
          payments, not real money.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Total users" value={formatCompactNumber(totalUsers)} />
        <StatCard label="Plans started" value={formatCompactNumber(totalPlans)} />
        <StatCard label="Total revenue" value={formatCompactCurrency(totalRevenueCents)} sublabel="paid orders only" />
        <StatCard label="Paid orders" value={formatCompactNumber(paidOrderCount)} />
        <StatCard label="Conversion rate" value={`${conversionRate.toFixed(1)}%`} sublabel="started → finalized" />
        <StatCard label="Avg order value" value={formatCurrency(avgOrderValueCents)} />
      </div>

      <form className="flex items-center gap-2 text-sm">
        <span className="text-gray-500">Trend range:</span>
        {MONTH_RANGE_OPTIONS.map((n) => (
          <a
            key={n}
            href={`/admin/analytics?months=${n}`}
            className={`rounded px-2 py-1 ${monthRange === n ? "bg-gray-900 text-white" : "border text-gray-600 hover:bg-gray-100"}`}
          >
            {n} months
          </a>
        ))}
      </form>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="module-panel p-4">
          <h2 className="mb-3 text-sm font-medium">Revenue by month</h2>
          <VerticalBarChart
            data={months.map((m) => ({ label: formatMonthLabel(m), value: revenueByMonth.get(m) ?? 0 }))}
            formatValue={formatCompactCurrency}
          />
        </section>

        <section className="module-panel p-4">
          <h2 className="mb-3 text-sm font-medium">New users by month</h2>
          <VerticalBarChart
            data={months.map((m) => ({ label: formatMonthLabel(m), value: usersByMonth.get(m) ?? 0 }))}
            formatValue={formatCompactNumber}
            color="var(--series-aqua)"
          />
        </section>

        <section className="module-panel p-4">
          <h2 className="mb-3 text-sm font-medium">Plans by status (funnel)</h2>
          <HorizontalBarChart data={plansByStatus} formatValue={formatCompactNumber} />
        </section>

        <section className="module-panel p-4">
          <h2 className="mb-3 text-sm font-medium">Revenue by bundle type</h2>
          <Legend items={revenueByBundle.map((d) => ({ label: d.label, color: d.color }))} />
          <HorizontalBarChart data={revenueByBundle} formatValue={formatCompactCurrency} />
        </section>

        <section className="module-panel p-4">
          <h2 className="mb-3 text-sm font-medium">Orders: individual vs. couple</h2>
          <Legend items={orderTypeSplit.map((d) => ({ label: d.label, color: d.color }))} />
          <HorizontalBarChart data={orderTypeSplit} formatValue={formatCompactNumber} />
        </section>

        <section className="module-panel p-4">
          <h2 className="mb-3 text-sm font-medium">Plans by state (top 15)</h2>
          <HorizontalBarChart data={plansByState} formatValue={formatCompactNumber} />
        </section>
      </div>
    </main>
  );
}
