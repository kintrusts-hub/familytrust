import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "../../analytics/format";
import { PromoteToDirectorForm } from "./promote-to-director-form";
import {
  setPartnerStatus,
  approveChannelPartner,
  rejectChannelPartner,
  setReferralCommissionPercent,
  markReferralCommissionPaid,
} from "../actions";

const BUNDLE_LABELS: Record<string, string> = {
  wills_bundle: "Wills",
  trusts_bundle: "Trusts",
};

export default async function ChannelPartnerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const { id } = await params;

  const [{ data: partner }, { data: referralCommissions }] = await Promise.all([
    admin
      .from("channel_partners")
      .select(
        "id, business_name, contact_name, contact_phone, primary_state, primary_city, status, director_id, referral_code, referral_commission_percent, directors(business_name)"
      )
      .eq("id", id)
      .maybeSingle(),
    admin
      .from("channel_partner_referral_commissions")
      .select("id, bundle_type, base_cents, commission_percent_at_payout, commission_cents, status, created_at")
      .eq("channel_partner_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (!partner) notFound();

  const directorName = (partner.directors as unknown as { business_name: string } | null)?.business_name;

  // Only relevant once this partner is active — used to decide whether to
  // show "Promote to Director" (an active partner not already one).
  const { data: ownerMembership } = await admin
    .from("channel_partner_members")
    .select("user_id")
    .eq("channel_partner_id", id)
    .eq("role", "owner")
    .maybeSingle();
  const { data: existingDirectorMembership } = ownerMembership
    ? await admin.from("director_members").select("id").eq("user_id", ownerMembership.user_id).maybeSingle()
    : { data: null };
  const canPromoteToDirector = partner.status === "active" && ownerMembership && !existingDirectorMembership;

  return (
    <main className="p-8">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">{partner.business_name}</h1>
          <p className="text-sm text-gray-500">
            {[partner.primary_city, partner.primary_state].filter(Boolean).join(", ") || "No location on file"}
            {partner.contact_name && ` · ${partner.contact_name}`}
            {partner.contact_phone && ` · ${partner.contact_phone}`}
          </p>
          {directorName && (
            <p className="text-sm text-gray-500">
              Managed under:{" "}
              <Link href={`/admin/directors/${partner.director_id}`} className="underline">
                {directorName}
              </Link>
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={partner.status} />
          {partner.status === "pending" ? (
            <>
              <form action={approveChannelPartner}>
                <input type="hidden" name="partner_id" value={partner.id} />
                <button type="submit" className="rounded bg-gray-900 px-3 py-1.5 text-sm text-white">
                  Approve
                </button>
              </form>
              <form action={rejectChannelPartner}>
                <input type="hidden" name="partner_id" value={partner.id} />
                <button type="submit" className="rounded border px-3 py-1.5 text-sm text-red-700 hover:bg-red-50">
                  Reject
                </button>
              </form>
            </>
          ) : (
            <form action={setPartnerStatus}>
              <input type="hidden" name="partner_id" value={partner.id} />
              <input type="hidden" name="status" value={partner.status === "active" ? "suspended" : "active"} />
              <button type="submit" className="rounded border px-3 py-1.5 text-sm hover:bg-gray-50">
                {partner.status === "active" ? "Suspend" : "Reactivate"}
              </button>
            </form>
          )}
        </div>
      </div>

      {canPromoteToDirector && (
        <div className="mb-6 max-w-md">
          <PromoteToDirectorForm partnerId={partner.id} defaultBusinessName={partner.business_name} />
        </div>
      )}

      <div className="module-panel mb-6 p-4">
        <p className="mb-1 text-sm font-medium">Referral link</p>
        <p className="text-sm text-gray-500">
          {(process.env.NEXT_PUBLIC_SITE_URL ?? "https://kintrusts.com") + "/sign-up?ref=" + partner.referral_code}
        </p>
        <form action={setReferralCommissionPercent} className="mt-2 flex items-center gap-1">
          <input type="hidden" name="partner_id" value={partner.id} />
          <label className="text-sm text-gray-500">Commission</label>
          <input
            type="number"
            name="referral_commission_percent"
            min={0}
            max={100}
            step="0.1"
            defaultValue={partner.referral_commission_percent}
            className="w-16 rounded border px-2 py-0.5 text-sm"
          />
          <span className="text-sm">%</span>
          <button type="submit" className="rounded border px-2 py-1 text-xs hover:bg-gray-50">
            Save
          </button>
        </form>
      </div>

      <section>
        <h2 className="mb-2 text-sm font-medium">Referral commissions</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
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
            {(referralCommissions ?? []).map((c) => (
              <tr key={c.id} className="border-b">
                <td className="py-2">{BUNDLE_LABELS[c.bundle_type] ?? c.bundle_type}</td>
                <td className="py-2">{formatCurrency(c.base_cents)}</td>
                <td className="py-2">{c.commission_percent_at_payout}%</td>
                <td className="py-2 font-medium">{formatCurrency(c.commission_cents)}</td>
                <td className="py-2">
                  <StatusBadge status={c.status} />
                </td>
                <td className="py-2">{new Date(c.created_at).toLocaleDateString()}</td>
                <td className="py-2">
                  {c.status === "unpaid" && (
                    <form action={markReferralCommissionPaid}>
                      <input type="hidden" name="commission_id" value={c.id} />
                      <input type="hidden" name="partner_id" value={partner.id} />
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
        {!referralCommissions?.length && (
          <p className="mt-2 text-sm text-gray-500">
            No referral commission yet — this fills in when someone signs up through this partner&apos;s
            link and pays.
          </p>
        )}
      </section>
    </main>
  );
}
