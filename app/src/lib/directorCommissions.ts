import "server-only";
import type { createServiceRoleClient } from "@/lib/supabase/server";
import { BUNDLE_PRICE_CENTS } from "@/lib/stripe";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

// Fires once a specific partner_credits row is redeemed (see
// api/stripe/checkout/route.ts's redemption branch, right after
// finalizePlan) — that's the only moment a "sale" is both real and
// attributable to a specific credit. No-ops for the common case of a
// partner with no director assigned.
//
// The commission base is the bundle's full retail price (BUNDLE_PRICE_CENTS)
// — a flat rate on retail, not on the wholesale price the partner actually
// paid for this credit. Deliberate: unlike a wholesale-based override, this
// doesn't shrink as the partner's own tier discount grows, so a director's
// per-unit take stays constant regardless of which tier the partner
// redeeming it happens to sit at.
export async function recordDirectorCommission(
  admin: ServiceClient,
  partnerCreditId: string
): Promise<void> {
  const { data: credit } = await admin
    .from("partner_credits")
    .select("channel_partner_id, bundle_type")
    .eq("id", partnerCreditId)
    .single();
  if (!credit) return;

  const { data: partner } = await admin
    .from("channel_partners")
    .select("director_id")
    .eq("id", credit.channel_partner_id)
    .single();
  if (!partner?.director_id) return;

  const { data: director } = await admin
    .from("directors")
    .select("override_commission_percent")
    .eq("id", partner.director_id)
    .single();
  if (!director) return;

  const baseCents = BUNDLE_PRICE_CENTS[credit.bundle_type];
  if (!baseCents) return;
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
