import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { Pagination, PAGE_SIZE } from "../pagination";
import { NewPartnerForm } from "./new-partner-form";

const PARTNER_STATUSES = ["pending", "active", "suspended", "rejected"];

export default async function ChannelPartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);

  const { data: partners } = await admin
    .from("channel_partners")
    .select("id, business_name, status, primary_state, primary_city, referral_code, referral_commission_percent, created_at");

  let rows = (partners ?? []).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  if (params.status) rows = rows.filter((r) => r.status === params.status);
  if (params.search) {
    const q = params.search.toLowerCase();
    rows = rows.filter(
      (r) => r.business_name.toLowerCase().includes(q) || r.referral_code.toLowerCase() === q
    );
  }

  const totalCount = rows.length;
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = params.search || params.status;

  return (
    <main className="p-8">
      <h1 className="mb-1 text-xl font-semibold">Channel Partners</h1>
      <p className="mb-6 text-sm text-gray-500">
        {totalCount} partners. Referral-link only — a partner shares their link, gets a flat 30%
        commission when someone signs up through it and pays. No upfront purchase, no inventory.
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
            <th className="py-2">Status</th>
            <th className="py-2">Referral %</th>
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
                <StatusBadge status={row.status} />
              </td>
              <td className="py-2">{row.referral_commission_percent}%</td>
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
