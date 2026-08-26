import "server-only";
import { randomBytes } from "crypto";
import type { createServiceRoleClient } from "@/lib/supabase/server";
import { BUNDLE_PRICE_CENTS } from "@/lib/stripe";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

// Platinum (40% off) removed — nobody had reached it yet, and stacked with
// a director's override commission on top, margin at that discount got too
// thin once referred customers also started getting their own 10% off
// (lib/referralCommissions.ts). Gold (51+ units/year) is now the top tier.
export type PartnerTier = "bronze" | "silver" | "gold";

// §9 decision log — annual re-qualification thresholds (units purchased
// within the calendar year) and their discount off retail. Order matters:
// index is used to compare tiers (higher index = higher tier).
export const TIER_ORDER: PartnerTier[] = ["bronze", "silver", "gold"];

const TIER_THRESHOLDS: Record<PartnerTier, number> = {
  bronze: 1,
  silver: 26,
  gold: 51,
};

export const TIER_DISCOUNT_PERCENT: Record<PartnerTier, number> = {
  bronze: 10,
  silver: 20,
  gold: 30,
};

// A brand-new partner (0 units, no prior year) starts at Bronze — see §9
// decision log. Otherwise, the highest tier whose threshold the unit count
// meets or exceeds.
export function tierForUnits(units: number): PartnerTier {
  let tier: PartnerTier = "bronze";
  for (const t of TIER_ORDER) {
    if (units >= TIER_THRESHOLDS[t]) tier = t;
  }
  return tier;
}

// Mid-year, a partner's tier can only rise, never fall (§9 decision log —
// the airline-elite-status pattern): whichever is higher between the tier
// locked in on Jan 1 and what this year's purchases-so-far would imply.
export function effectiveTierMidYear(lockedInTier: PartnerTier, unitsThisYearSoFar: number): PartnerTier {
  const impliedTier = tierForUnits(unitsThisYearSoFar);
  return TIER_ORDER.indexOf(impliedTier) > TIER_ORDER.indexOf(lockedInTier) ? impliedTier : lockedInTier;
}

export function discountedUnitPriceCents(bundleType: string, tier: PartnerTier): number {
  const retailCents = BUNDLE_PRICE_CENTS[bundleType];
  if (!retailCents) throw new Error(`No price configured for ${bundleType}`);
  const discount = TIER_DISCOUNT_PERCENT[tier];
  return Math.round(retailCents * (1 - discount / 100));
}

// Sum of units from *paid* purchases confirmed within the given calendar
// year — this is the year-to-date figure both the mid-year upgrade check and
// the Jan 1 tier lock-in are computed from. No separate running counter to
// keep in sync (§9.2): it's always derived from partner_credit_purchases.
export async function unitsPurchasedInYear(
  supabase: ServiceClient,
  channelPartnerId: string,
  year: number
): Promise<number> {
  const { data } = await supabase
    .from("partner_credit_purchases")
    .select("quantity, confirmed_at")
    .eq("channel_partner_id", channelPartnerId)
    .eq("status", "paid")
    .gte("confirmed_at", `${year}-01-01T00:00:00Z`)
    .lt("confirmed_at", `${year + 1}-01-01T00:00:00Z`);

  return (data ?? []).reduce((sum, row) => sum + row.quantity, 0);
}

// The floor a partner's tier can't fall below for the given year — i.e. what
// they closed the *previous* year at (§9 decision log: "on Jan 1, a
// partner's tier for the new year locks in based on total units purchased
// in the year that just ended"). No prior-year history row (brand new
// partner, or a year with zero purchase activity) floors at Bronze. There's
// no scheduled Jan-1 job that writes this automatically yet — like
// sendReviewReminderEmail in lib/resend.ts, this is read on demand (here, at
// the next purchase confirmation) rather than on a cron.
export async function lockedInTierEnteringYear(
  supabase: ServiceClient,
  channelPartnerId: string,
  year: number
): Promise<PartnerTier> {
  const { data } = await supabase
    .from("channel_partner_tier_history")
    .select("tier")
    .eq("channel_partner_id", channelPartnerId)
    .eq("year", year - 1)
    .maybeSingle();

  return (data?.tier as PartnerTier | undefined) ?? "bronze";
}

// Random, unambiguous (no 0/O/1/I) codes — reference_code is read back by an
// admin off a bank statement memo line (§9.3 flow 1), redemption_code ends
// up in a customer-facing invite email, so both need to be easy to type/read
// correctly, not just unique.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

export function generateReferenceCode(): string {
  return `REF-${randomCode(8)}`;
}

export function generateRedemptionCode(): string {
  return `KT-${randomCode(10)}`;
}

// Ends up in a public, shareable link (kintrusts.com/sign-up?ref=CODE), so
// same unambiguous-alphabet reasoning applies.
export function generateReferralCode(): string {
  return randomCode(8);
}

// The redemption lookup for api/stripe/checkout's credit-skips-Stripe branch
// (§9.3 flow 3) — an unredeemed credit invited to this exact email, for this
// exact bundle type. Email match is case-insensitive since invite composers
// and auth providers don't reliably preserve case.
export async function findRedeemablePartnerCredit(
  supabase: ServiceClient,
  email: string,
  bundleType: string
) {
  const { data } = await supabase
    .from("partner_credits")
    .select("id, channel_partner_id")
    .eq("status", "invited")
    .eq("bundle_type", bundleType)
    .ilike("invited_email", email)
    .limit(1)
    .maybeSingle();

  return data;
}
