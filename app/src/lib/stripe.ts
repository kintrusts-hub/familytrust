import "server-only";
import Stripe from "stripe";

// Lazy singleton — constructing Stripe eagerly at module scope throws
// immediately if STRIPE_SECRET_KEY is unset, which breaks the Next.js build
// itself (route modules get imported during "Collecting page data" even
// though no request is made). Deferring construction until first use means
// a missing key only breaks the Stripe routes at runtime, not the whole build.
let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not set — see .env.example");
    }
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  }
  return _stripe;
}

// WILLS_REQUIREMENTS.md §13: freemium unlock — free to complete the
// questionnaire, pay once to unlock the final, watermark-free documents.
// Amount is a placeholder pending an actual pricing decision.
export const WILLS_BUNDLE_PRICE_CENTS = 12900;

// TRUSTS_REQUIREMENTS.md §13: same freemium pattern, priced higher than
// Wills — deed drafting/recording carries more per-state legal complexity
// and liability. Also a placeholder pending an actual pricing decision.
export const TRUSTS_BUNDLE_PRICE_CENTS = 19900;

export const BUNDLE_PRICE_CENTS: Record<string, number> = {
  wills_bundle: WILLS_BUNDLE_PRICE_CENTS,
  trusts_bundle: TRUSTS_BUNDLE_PRICE_CENTS,
};
