import { NextResponse } from "next/server";
import { verifySession } from "@/lib/dal";
import { getStripe, BUNDLE_PRICE_CENTS, BUNDLE_COUPLE_PRICE_CENTS } from "@/lib/stripe";
import { findPartnerPlanId } from "@/lib/householdPricing";
import { REFERRAL_CUSTOMER_DISCOUNT_PERCENT } from "@/lib/referralCommissions";

const BUNDLE_LABELS: Record<string, string> = {
  wills_bundle: "Wills bundle — final documents",
  trusts_bundle: "Trusts bundle — final documents",
};

const BUNDLE_COUPLE_LABELS: Record<string, string> = {
  wills_bundle: "Wills bundle — final documents (couple)",
  trusts_bundle: "Trusts bundle — final documents (couple)",
};

const BUNDLE_CANCEL_PATHS: Record<string, string> = {
  wills_bundle: "/wizard/household",
  trusts_bundle: "/wizard/trust-grantor",
};

// Creates a Checkout Session to unlock the final documents for a plan
// (WILLS_REQUIREMENTS.md §13 / TRUSTS_REQUIREMENTS.md §13 freemium model).
// The webhook (../webhook/route.ts) is what actually marks the order paid
// and regenerates the plan's documents watermark-free.
export async function POST(request: Request) {
  const { user, supabase } = await verifySession();
  const { planId } = (await request.json()) as { planId?: string };
  if (!planId) return NextResponse.json({ error: "Missing planId" }, { status: 400 });

  const { data: plan, error: planError } = await supabase
    .from("plans")
    .select("id, plan_type, household_id, user_id, trust_structure")
    .eq("id", planId)
    .single();
  if (planError || !plan) {
    return NextResponse.json({ error: planError?.message ?? "Plan not found" }, { status: 404 });
  }

  const partnerPlanId = await findPartnerPlanId(supabase, plan);
  const isJointTrust = plan.trust_structure === "joint";
  const baseAmountCents = partnerPlanId || isJointTrust
    ? BUNDLE_COUPLE_PRICE_CENTS[plan.plan_type]
    : BUNDLE_PRICE_CENTS[plan.plan_type];
  if (!baseAmountCents) {
    return NextResponse.json({ error: `No price configured for ${plan.plan_type}` }, { status: 400 });
  }

  // A referred customer (profiles.referred_by_channel_partner_id, set once
  // at signup via ?ref=CODE) gets a discount off whatever price would
  // otherwise apply — the actual incentive to buy through a partner instead
  // of going direct. The referring partner's own commission (recorded from
  // the webhook once this order is paid) is computed off this same
  // discounted amount, not the original price.
  const { data: profile } = await supabase
    .from("profiles")
    .select("referred_by_channel_partner_id")
    .eq("id", user.id)
    .single();
  const isReferred = Boolean(profile?.referred_by_channel_partner_id);
  const amountCents = isReferred
    ? Math.round(baseAmountCents * (1 - REFERRAL_CUSTOMER_DISCOUNT_PERCENT / 100))
    : baseAmountCents;

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      user_id: user.id,
      plan_id: planId,
      partner_plan_id: partnerPlanId,
      bundle_type: plan.plan_type,
      amount_cents: amountCents,
      status: "pending",
    })
    .select()
    .single();
  if (error || !order) {
    return NextResponse.json({ error: error?.message ?? "Could not create order" }, { status: 500 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const cancelPath = BUNDLE_CANCEL_PATHS[plan.plan_type] ?? "/dashboard";
  const labels = partnerPlanId || isJointTrust ? BUNDLE_COUPLE_LABELS : BUNDLE_LABELS;
  const baseLabel = labels[plan.plan_type] ?? "Final documents";
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: amountCents,
          product_data: {
            name: isReferred
              ? `${baseLabel} (${REFERRAL_CUSTOMER_DISCOUNT_PERCENT}% partner discount applied)`
              : baseLabel,
          },
        },
        quantity: 1,
      },
    ],
    success_url: `${siteUrl}/dashboard?checkout=success`,
    cancel_url: `${siteUrl}${cancelPath}?plan=${planId}&checkout=cancelled`,
    metadata: { order_id: order.id, plan_id: planId },
  });

  await supabase.from("orders").update({ stripe_checkout_session_id: session.id }).eq("id", order.id);

  return NextResponse.json({ url: session.url });
}
