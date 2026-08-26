import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { StatusBadge } from "@/components/status-badge";
import { formatCurrency } from "../../analytics/format";
import { TierBadge } from "../tier-badge";
import { PurchaseRequestForm } from "./purchase-request-form";
import { InviteCustomerForm } from "./invite-customer-form";
import { PromoteToDirectorForm } from "./promote-to-director-form";
import {
  confirmPurchase,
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

  const [{ data: partner }, { data: purchases }, { data: credits }, { data: tierHistory }, { data: referralCommissions }] =
    await Promise.all([
      admin
        .from("channel_partners")
        .select(
          "id, business_name, contact_name, contact_phone, primary_state, primary_city, current_tier, status, director_id, referral_code, referral_commission_percent, directors(business_name)"
        )
        .eq("id", id)
        .maybeSingle(),
      admin
        .from("partner_credit_purchases")
        .select("id, bundle_type, quantity, unit_price_cents, total_cents, tier_at_purchase, reference_code, status, confirmed_at, created_at")
        .eq("channel_partner_id", id)
        .order("created_at", { ascending: false }),
      admin
        .from("partner_credits")
        .select("bundle_type, status, invited_email, invited_at, redeemed_at")
        .eq("channel_partner_id", id)
        .order("created_at", { ascending: false }),
      admin
        .from("channel_partner_tier_history")
        .select("year, units_purchased, tier, changed_at")
        .eq("channel_partner_id", id)
        .order("year", { ascending: false }),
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

  const creditRows = credits ?? [];
  const creditSummary = { available: 0, invited: 0, redeemed: 0, expired: 0 };
  for (const c of creditRows) {
    creditSummary[c.status as keyof typeof creditSummary]++;
  }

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
          <TierBadge tier={partner.current_tier} />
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

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="module-panel p-3">
          <p className="text-xs text-gray-500">Available credits</p>
          <p className="text-lg font-semibold">{creditSummary.available}</p>
        </div>
        <div className="module-panel p-3">
          <p className="text-xs text-gray-500">Invited</p>
          <p className="text-lg font-semibold">{creditSummary.invited}</p>
        </div>
        <div className="module-panel p-3">
          <p className="text-xs text-gray-500">Redeemed</p>
          <p className="text-lg font-semibold">{creditSummary.redeemed}</p>
        </div>
        <div className="module-panel p-3">
          <p className="text-xs text-gray-500">Expired</p>
          <p className="text-lg font-semibold">{creditSummary.expired}</p>
        </div>
      </div>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <PurchaseRequestForm partnerId={partner.id} />
        <InviteCustomerForm partnerId={partner.id} />
      </div>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-medium">Purchase history</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2">Bundle</th>
              <th className="py-2">Qty</th>
              <th className="py-2">Unit price</th>
              <th className="py-2">Total</th>
              <th className="py-2">Tier</th>
              <th className="py-2">Reference code</th>
              <th className="py-2">Status</th>
              <th className="py-2">Requested</th>
              <th className="py-2"></th>
            </tr>
          </thead>
          <tbody>
            {(purchases ?? []).map((p) => (
              <tr key={p.id} className="border-b">
                <td className="py-2">{BUNDLE_LABELS[p.bundle_type] ?? p.bundle_type}</td>
                <td className="py-2">{p.quantity}</td>
                <td className="py-2">{formatCurrency(p.unit_price_cents)}</td>
                <td className="py-2">{formatCurrency(p.total_cents)}</td>
                <td className="py-2">
                  <TierBadge tier={p.tier_at_purchase} />
                </td>
                <td className="py-2 font-mono text-xs">{p.reference_code}</td>
                <td className="py-2">
                  <StatusBadge status={p.status} />
                </td>
                <td className="py-2">{new Date(p.created_at).toLocaleDateString()}</td>
                <td className="py-2">
                  {p.status === "awaiting_payment" && (
                    <form action={confirmPurchase}>
                      <input type="hidden" name="purchase_id" value={p.id} />
                      <button type="submit" className="rounded bg-gray-900 px-2 py-1 text-xs text-white">
                        Confirm payment received
                      </button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!purchases?.length && <p className="mt-2 text-sm text-gray-500">No purchase requests yet.</p>}
      </section>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-medium">Sent invites</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2">Bundle</th>
              <th className="py-2">Email</th>
              <th className="py-2">Status</th>
              <th className="py-2">Invited</th>
              <th className="py-2">Redeemed</th>
            </tr>
          </thead>
          <tbody>
            {creditRows
              .filter((c) => c.status !== "available")
              .map((c, i) => (
                <tr key={i} className="border-b">
                  <td className="py-2">{BUNDLE_LABELS[c.bundle_type] ?? c.bundle_type}</td>
                  <td className="py-2">{c.invited_email ?? "—"}</td>
                  <td className="py-2">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-2">{c.invited_at ? new Date(c.invited_at).toLocaleDateString() : "—"}</td>
                  <td className="py-2">{c.redeemed_at ? new Date(c.redeemed_at).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
          </tbody>
        </table>
        {!creditRows.some((c) => c.status !== "available") && (
          <p className="mt-2 text-sm text-gray-500">No invites sent yet.</p>
        )}
      </section>

      <section className="mb-8">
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

      <section>
        <h2 className="mb-2 text-sm font-medium">Tier history</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2">Year</th>
              <th className="py-2">Units purchased</th>
              <th className="py-2">Tier</th>
              <th className="py-2">Last updated</th>
            </tr>
          </thead>
          <tbody>
            {(tierHistory ?? []).map((h) => (
              <tr key={h.year} className="border-b">
                <td className="py-2">{h.year}</td>
                <td className="py-2">{h.units_purchased}</td>
                <td className="py-2">
                  <TierBadge tier={h.tier} />
                </td>
                <td className="py-2">{new Date(h.changed_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!tierHistory?.length && (
          <p className="mt-2 text-sm text-gray-500">
            No confirmed purchases yet — tier locks in the first time a purchase is confirmed paid.
          </p>
        )}
      </section>
    </main>
  );
}
