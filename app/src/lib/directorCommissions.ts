import "server-only";
import type { createServiceRoleClient } from "@/lib/supabase/server";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

// Fires once a specific partner_credits row is redeemed (see
// api/stripe/checkout/route.ts's redemption branch, right after
// finalizePlan) — that's the only moment a "sale" is both real and
// attributable to a specific wholesale purchase. No-ops for the common case
// of a partner with no director assigned.
//
// The commission base is the wholesale unit_price_cents the partner
// originally paid for THIS credit (locked in on partner_credit_purchases at
// purchase time) — not any resale price, which KinTrusts has no visibility
// into (orders.amount_cents is 0 for every redeemed-credit order).
export async function recordDirectorCommission(
  admin: ServiceClient,
  partnerCreditId: string
): Promise<void> {
  const { data: credit } = await admin
    .from("partner_credits")
    .select("channel_partner_id, purchase_id, bundle_type")
    .eq("id", partnerCreditId)
    .single();
  if (!credit) return;

  const { data: partner } = await admin
    .from("channel_partners")
    .select("director_id")
    .eq("id", credit.channel_partner_id)
    .single();
  if (!partner?.director_id) return;

  const [{ data: purchase }, { data: director }] = await Promise.all([
    admin.from("partner_credit_purchases").select("unit_price_cents").eq("id", credit.purchase_id).single(),
    admin.from("directors").select("override_commission_percent").eq("id", partner.director_id).single(),
  ]);
  if (!purchase || !director) return;

  const baseCents = purchase.unit_price_cents;
  const percent = director.override_commission_percent;
  const commissionCents = Math.round((baseCents * percent) / 100);

  await admin.from("director_commission_payouts").insert({
    director_id: partner.director_id,
    channel_partner_id: credit.channel_partner_id,
    partner_credit_id: partnerCreditId,
    bundle_type: credit.bundle_type,
    base_cents: baseCents,
    commission_percent_at_payout: percent,
    commission_cents: commissionCents,
  });
}
