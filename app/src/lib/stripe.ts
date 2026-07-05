import "server-only";
import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// WILLS_REQUIREMENTS.md §13: freemium unlock — free to complete the
// questionnaire, pay once to unlock the final, watermark-free documents.
// Amount is a placeholder pending an actual pricing decision.
export const WILLS_BUNDLE_PRICE_CENTS = 12900;
