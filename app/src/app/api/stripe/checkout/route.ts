import { NextResponse } from "next/server";
import { verifySession } from "@/lib/dal";
import { getStripe, WILLS_BUNDLE_PRICE_CENTS } from "@/lib/stripe";

// Creates a Checkout Session to unlock the final documents for a plan
// (WILLS_REQUIREMENTS.md §13 freemium model). The webhook (../webhook/route.ts)
// is what actually marks the order paid and the plan finalized.
export async function POST(request: Request) {
  const { user, supabase } = await verifySession();
  const { planId } = (await request.json()) as { planId?: string };
  if (!planId) return NextResponse.json({ error: "Missing planId" }, { status: 400 });

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      user_id: user.id,
      plan_id: planId,
      bundle_type: "wills_bundle",
      amount_cents: WILLS_BUNDLE_PRICE_CENTS,
      status: "pending",
    })
    .select()
    .single();
  if (error || !order) {
    return NextResponse.json({ error: error?.message ?? "Could not create order" }, { status: 500 });
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: WILLS_BUNDLE_PRICE_CENTS,
          product_data: { name: "Wills bundle — final documents" },
        },
        quantity: 1,
      },
    ],
    success_url: `${siteUrl}/dashboard?checkout=success`,
    cancel_url: `${siteUrl}/wizard/household?plan=${planId}&checkout=cancelled`,
    metadata: { order_id: order.id, plan_id: planId },
  });

  await supabase.from("orders").update({ stripe_checkout_session_id: session.id }).eq("id", order.id);

  return NextResponse.json({ url: session.url });
}
