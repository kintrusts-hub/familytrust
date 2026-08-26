import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { Pagination, PAGE_SIZE } from "../pagination";
import { TierBadge } from "./tier-badge";
import { NewPartnerForm } from "./new-partner-form";

const TIERS = ["bronze", "silver", "gold", "platinum"];
const PARTNER_STATUSES = ["pending", "active", "suspended", "rejected"];

// Aggregate credit stats are computed in-memory (same "hundreds of rows"
// approach as admin/customers, admin/orders) rather than as SQL — there's no
// partner-portal UI generating this data yet, so row counts are small.
export default async function ChannelPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; tier?: string; status?: string; page?: string }>;
}) {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  const [{ data: partners }, { data: credits }, { data: purchases }] = await Promise.all([
    admin
      .from("channel_partners")
      .select("id, business_name, current_tier, status, primary_state, primary_city, referral_code, created_at"),
    admin.from("partner_credits").select("channel_partner_id, status"),
    admin.from("partner_credit_purchases").select("channel_partner_id, status"),
  ]);

  const creditsByPartner = new Map<string, { available: number; invited: number; redeemed: number }>();
  for (const c of credits ?? []) {
    const bucket = creditsByPartner.get(c.channel_partner_id) ?? { available: 0, invited: 0, redeemed: 0 };
    if (c.status === "available") bucket.available++;
    else if (c.status === "invited") bucket.invited++;
    else if (c.status === "redeemed") bucket.redeemed++;
    creditsByPartner.set(c.channel_partner_id, bucket);
  }

  const pendingPurchaseByPartner = new Map<string, number>();
  for (const p of purchases ?? []) {
    if (p.status !== "awaiting_payment") continue;
    pendingPurchaseByPartner.set(p.channel_partner_id, (pendingPurchaseByPartner.get(p.channel_partner_id) ?? 0) + 1);
  }

  let rows = (partners ?? [])
    .map((p) => ({
      ...p,
      credits: creditsByPartner.get(p.id) ?? { available: 0, invited: 0, redeemed: 0 },
      pendingPurchases: pendingPurchaseByPartner.get(p.id) ?? 0,
    }))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  if (params.tier) rows = rows.filter((r) => r.current_tier === params.tier);
  if (params.status) rows = rows.filter((r) => r.status === params.status);
  if (params.search) {
    const q = params.search.toLowerCase();
    rows = rows.filter(
      (r) => r.business_name.toLowerCase().includes(q) || r.referral_code.toLowerCase() === q
    );
  }

  const totalCount = rows.length;
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = params.search || params.tier || params.status;

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Channel Partners</h1>
      <p className="mb-6 text-sm text-gray-500">
        {totalCount} partners. Bulk-purchase resellers (GO_TO_MARKET.md §9) — no self-serve partner
        portal yet, so partners and purchase requests are recorded here until partner.kintrusts.com
        exists.
      </p>

      <form className="mb-4 flex flex-wrap items-end gap-3 text-sm">
        <label className="block">
          Search
          <input
            type="text"
            name="search"
            defaultValue={params.search ?? ""}
            placeholder="Business name or partner code"
            className="mt-1 block rounded border px-2 py-1.5"
          />
        </label>
        <label className="block">
          Tier
          <select name="tier" defaultValue={params.tier ?? ""} className="mt-1 block rounded border px-2 py-1.5">
            <option value="">All</option>
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {t[0].toUpperCase() + t.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Status
          <select name="status" defaultValue={params.status ?? ""} className="mt-1 block rounded border px-2 py-1.5">
            <option value="">All</option>
            {PARTNER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded bg-gray-900 px-3 py-1.5 text-white">
          Filter
        </button>
        {hasFilters && (
          <a href="/admin/channel-partners" className="text-gray-500 underline">
            Clear
          </a>
        )}
      </form>

      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left">
            <th className="py-2">Business</th>
            <th className="py-2">Location</th>
            <th className="py-2">Tier</th>
            <th className="py-2">Status</th>
            <th className="py-2">Credits (avail / invited / redeemed)</th>
            <th className="py-2">Pending purchases</th>
            <th className="py-2">Created</th>
          </tr>
        </thead>
        <tbody>
          {pageRows.map((row) => (
            <tr key={row.id} className="border-b">
              <td className="py-2">
                <Link href={`/admin/channel-partners/${row.id}`} className="underline">
                  {row.business_name}
                </Link>
              </td>
              <td className="py-2">{[row.primary_city, row.primary_state].filter(Boolean).join(", ") || "—"}</td>
              <td className="py-2">
                <TierBadge tier={row.current_tier} />
              </td>
              <td className="py-2">
                <StatusBadge status={row.status} />
              </td>
              <td className="py-2">
                {row.credits.available} / {row.credits.invited} / {row.credits.redeemed}
              </td>
              <td className="py-2">
                {row.pendingPurchases > 0 ? (
                  <span className="font-medium text-amber-700">{row.pendingPurchases} awaiting payment</span>
                ) : (
                  "—"
                )}
              </td>
              <td className="py-2">{new Date(row.created_at).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {!pageRows.length && <p className="mt-4 text-sm text-gray-500">No channel partners match.</p>}

      <Pagination basePath="/admin/channel-partners" searchParams={params} page={page} totalCount={totalCount} />

      <div className="mt-8 max-w-md">
        <NewPartnerForm />
      </div>
    </main>
  );
}
