import "server-only";
import type { createServiceRoleClient } from "@/lib/supabase/server";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

type PaidOrder = { id: string; bundle_type: string; amount_cents: number };

// Fires once per real, paid referral order (see api/stripe/webhook/route.ts's
// checkout.session.completed handler, right after recordReferralCommission)
// — pays whichever director tier(s) sit above the referring partner. A
// director with no parent_director_id displays as "Team Lead" and earns
// their override on this one sale; if that Team Lead has a parent
// (a "Program Lead"), the Program Lead earns their own override on the same
// sale too. Both computed off the same base (order.amount_cents — the
// actual amount paid, already net of the customer's referral discount),
// independently — never compounding one tier's cut on top of the other's.
export async function recordDirectorOverrideCommissions(
  admin: ServiceClient,
  order: PaidOrder,
  channelPartnerId: string
): Promise<void> {
  const { data: partner } = await admin
    .from("channel_partners")
    .select("director_id")
    .eq("id", channelPartnerId)
    .single();
  const teamLeadId = partner?.director_id;
  if (!teamLeadId) return;

  await payOverride(admin, teamLeadId, channelPartnerId, order);

  const { data: teamLead } = await admin
    .from("directors")
    .select("parent_director_id")
    .eq("id", teamLeadId)
    .single();
  const programLeadId = teamLead?.parent_director_id;
  if (programLeadId) {
    await payOverride(admin, programLeadId, channelPartnerId, order);
  }
}

async function payOverride(
  admin: ServiceClient,
  directorId: string,
  channelPartnerId: string,
  order: PaidOrder
): Promise<void> {
  const { data: director } = await admin
    .from("directors")
    .select("override_commission_percent, status")
    .eq("id", directorId)
    .single();
  if (!director || director.status !== "active") return;

  const percent = director.override_commission_percent;
  const commissionCents = Math.round((order.amount_cents * percent) / 100);

  // unique(director_id, order_id) is what makes this safe against Stripe's
  // at-least-once webhook delivery — same idempotency pattern as
  // recordReferralCommission (lib/referralCommissions.ts).
  const { error } = await admin.from("director_commission_payouts").insert({
    director_id: directorId,
    channel_partner_id: channelPartnerId,
    order_id: order.id,
    bundle_type: order.bundle_type,
    base_cents: order.amount_cents,
    commission_percent_at_payout: percent,
    commission_cents: commissionCents,
  });
  if (error && error.code !== "23505") throw new Error(error.message);
}
