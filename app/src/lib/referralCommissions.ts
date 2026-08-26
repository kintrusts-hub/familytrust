import "server-only";
import type { createServiceRoleClient } from "@/lib/supabase/server";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

// The actual incentive for a customer to buy through a partner's link
// instead of going direct — without this, referral links only benefited the
// partner, not the customer. Applied in api/stripe/checkout/route.ts before
// the order/Stripe session is created, so it flows through to everything
// downstream (order.amount_cents, and therefore the referral commission
// computed on that same discounted amount) with no separate logic needed.
export const REFERRAL_CUSTOMER_DISCOUNT_PERCENT = 10;

// Fires once per real, paid order (see api/stripe/webhook/route.ts's
// checkout.session.completed handler) — the only place a non-$0,
// non-credit-redemption order actually becomes 'paid'. No-ops for the
// common case of a customer who wasn't referred (profiles.
// referred_by_channel_partner_id null).
//
// Deliberately separate from recordDirectorCommission (lib/
// directorCommissions.ts), which only ever fires on gifted-credit
// redemptions — the two revenue streams never overlap, so there's no
// double-counting to guard against here.
export async function recordReferralCommission(
  admin: ServiceClient,
  order: { id: string; user_id: string; plan_id: string | null; bundle_type: string; amount_cents: number }
): Promise<void> {
  const { data: profile } = await admin
    .from("profiles")
    .select("referred_by_channel_partner_id")
    .eq("id", order.user_id)
    .single();
  const referredByPartnerId = profile?.referred_by_channel_partner_id;
  if (!referredByPartnerId) return;

  const { data: partner } = await admin
    .from("channel_partners")
    .select("referral_commission_percent")
    .eq("id", referredByPartnerId)
    .single();
  if (!partner) return;

  const commissionCents = Math.round((order.amount_cents * partner.referral_commission_percent) / 100);

  // unique(order_id) is what makes this safe against Stripe's at-least-once
  // webhook delivery — a retried checkout.session.completed for an
  // already-recorded order hits the constraint, which is silently ignored
  // here rather than left to throw (which would otherwise 500 the webhook
  // and trigger yet another Stripe retry).
  const { error } = await admin.from("channel_partner_referral_commissions").insert({
    channel_partner_id: referredByPartnerId,
    order_id: order.id,
    plan_id: order.plan_id,
    bundle_type: order.bundle_type,
    base_cents: order.amount_cents,
    commission_percent_at_payout: partner.referral_commission_percent,
    commission_cents: commissionCents,
  });
  if (error && error.code !== "23505") throw new Error(error.message);
}
