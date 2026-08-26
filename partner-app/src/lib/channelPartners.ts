import "server-only";
import { randomBytes } from "crypto";

// Trimmed duplicate of ../app/src/lib/channelPartners.ts's pricing/code
// pieces — see this app's README for why it's duplicated rather than
// shared. Tier *computation* (unitsPurchasedInYear, effectiveTierMidYear,
// lockedInTierEnteringYear) deliberately isn't duplicated here: that only
// runs when an admin confirms a payment (../app/src/app/admin/channel-
// partners/actions.ts), never from this app. This app only ever *reads* a
// partner's current_tier (already computed and stored) to price a new
// purchase request at it.

// Platinum removed — see ../app/src/lib/channelPartners.ts.
export type PartnerTier = "bronze" | "silver" | "gold";

export const TIER_DISCOUNT_PERCENT: Record<PartnerTier, number> = {
  bronze: 10,
  silver: 20,
  gold: 30,
};

// Same retail prices as ../app/src/lib/stripe.ts (WILLS_REQUIREMENTS.md §13 /
// TRUSTS_REQUIREMENTS.md §13) — individual-unit price, not the couple price,
// since a partner credit only ever covers one plan (see ../app's checkout
// route comment on the redemption branch).
export const BUNDLE_PRICE_CENTS: Record<string, number> = {
  wills_bundle: 4900,
  trusts_bundle: 29900,
};

export function discountedUnitPriceCents(bundleType: string, tier: PartnerTier): number {
  const retailCents = BUNDLE_PRICE_CENTS[bundleType];
  if (!retailCents) throw new Error(`No price configured for ${bundleType}`);
  const discount = TIER_DISCOUNT_PERCENT[tier];
  return Math.round(retailCents * (1 - discount / 100));
}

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
