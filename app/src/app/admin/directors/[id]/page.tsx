import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "../../analytics/format";
import {
  setDirectorStatus,
  setOverrideCommissionPercent,
  assignPartnerToDirector,
  unassignPartnerFromDirector,
  markCommissionPaid,
} from "../actions";

const BUNDLE_LABELS: Record<string, string> = {
  wills_bundle: "Wills",
  trusts_bundle: "Trusts",
};

export default async function DirectorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const { id } = await params;

  const [{ data: director }, { data: assignedPartners }, { data: unassignedPartners }, { data: payouts }] =
    await Promise.all([
      admin
        .from("directors")
        .select("id, business_name, contact_name, contact_phone, override_commission_percent, status")
        .eq("id", id)
        .maybeSingle(),
      admin
        .from("channel_partners")
        .select("id, business_name, current_tier, status")
        .eq("director_id", id),
      admin.from("channel_partners").select("id, business_name").is("director_id", null),
      admin
        .from("director_commission_payouts")
        .select(
          "id, channel_partner_id, bundle_type, base_cents, commission_percent_at_payout, commission_cents, status, created_at, paid_at"
        )
        .eq("director_id", id)
        .order("created_at", { ascending: false }),
    ]);

  if (!director) notFound();

  const partnerNameById = new Map((assignedPartners ?? []).map((p) => [p.id, p.business_name]));
  const unpaidTotalCents = (payouts ?? [])
    .filter((p) => p.status === "unpaid")
    .reduce((sum, p) => sum + p.commission_cents, 0);

  return (
    <main className="p-8">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">{director.business_name}</h1>
          <p className="text-sm text-gray-500">
            {director.contact_name}
            {director.contact_name && director.contact_phone && " · "}
            {director.contact_phone}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={director.status} />
          <form action={setDirectorStatus}>
            <input type="hidden" name="director_id" value={director.id} />
            <input type="hidden" name="status" value={director.status === "active" ? "suspended" : "active"} />
            <button type="submit" className="rounded border px-3 py-1.5 text-sm hover:bg-gray-50">
              {director.status === "active" ? "Suspend" : "Reactivate"}
            </button>
          </form>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="module-panel p-3">
          <p className="text-xs text-gray-500">Assigned partners</p>
          <p className="text-lg font-semibold">{assignedPartners?.length ?? 0}</p>
        </div>
        <div className="module-panel p-3">
          <p className="text-xs text-gray-500">Unpaid commission</p>
          <p className="text-lg font-semibold">{formatCurrency(unpaidTotalCents)}</p>
        </div>
        <div className="module-panel p-3">
          <p className="mb-1 text-xs text-gray-500">Override commission</p>
          <form action={setOverrideCommissionPercent} className="flex items-center gap-1">
            <input type="hidden" name="director_id" value={director.id} />
            <input
              type="number"
              name="override_commission_percent"
              min={0}
              max={100}
              step="0.1"
              defaultValue={director.override_commission_percent}
              className="field-input w-16 py-0.5 text-sm"
            />
            <span className="text-sm">%</span>
            <button type="submit" className="rounded border px-2 py-1 text-xs hover:bg-gray-50">
              Save
            </button>
          </form>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-medium">Assigned channel partners</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2">Business</th>
              <th className="py-2">Tier</th>
              <th className="py-2">Status</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {(assignedPartners ?? []).map((p) => (
              <tr key={p.id} className="border-b">
                <td className="py-2">
                  <Link href={`/admin/channel-partners/${p.id}`} className="underline">
                    {p.business_name}
                  </Link>
                </td>
                <td className="py-2 capitalize">{p.current_tier}</td>
                <td className="py-2">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-2">
                  <form action={unassignPartnerFromDirector}>
                    <input type="hidden" name="director_id" value={director.id} />
                    <input type="hidden" name="partner_id" value={p.id} />
                    <button type="submit" className="text-xs text-gray-500 underline">
                      Unassign
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!assignedPartners?.length && <p className="mt-2 text-sm text-gray-500">No partners assigned yet.</p>}

        {!!unassignedPartners?.length && (
          <form action={assignPartnerToDirector} className="mt-3 flex items-end gap-2">
            <input type="hidden" name="director_id" value={director.id} />
            <label className="block text-sm">
              Assign a partner
              <select name="partner_id" required className="field-input mt-1 block" defaultValue="">
                <option value="" disabled>
                  Choose a channel partner…
                </option>
                {unassignedPartners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.business_name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="rounded bg-gray-900 px-3 py-1.5 text-sm text-white">
              Assign
            </button>
          </form>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium">Commission payouts</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2">Partner</th>
              <th className="py-2">Bundle</th>
              <th className="py-2">Base</th>
              <th className="py-2">Rate</th>
              <th className="py-2">Commission</th>
              <th className="py-2">Status</th>
              <th className="py-2">Recorded</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {(payouts ?? []).map((p) => (
              <tr key={p.id} className="border-b">
                <td className="py-2">{partnerNameById.get(p.channel_partner_id) ?? "—"}</td>
                <td className="py-2">{BUNDLE_LABELS[p.bundle_type] ?? p.bundle_type}</td>
                <td className="py-2">{formatCurrency(p.base_cents)}</td>
                <td className="py-2">{p.commission_percent_at_payout}%</td>
                <td className="py-2 font-medium">{formatCurrency(p.commission_cents)}</td>
                <td className="py-2">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-2">{new Date(p.created_at).toLocaleDateString()}</td>
                <td className="py-2">
                  {p.status === "unpaid" && (
                    <form action={markCommissionPaid}>
                      <input type="hidden" name="payout_id" value={p.id} />
                      <input type="hidden" name="director_id" value={director.id} />
                      <button type="submit" className="rounded bg-gray-900 px-2 py-1 text-xs text-white">
                        Mark paid
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!payouts?.length && (
          <p className="mt-2 text-sm text-gray-500">
            No commission recorded yet — this fills in as this director&apos;s partners redeem credits.
          </p>
        )}
      </section>
    </main>
  );
}
