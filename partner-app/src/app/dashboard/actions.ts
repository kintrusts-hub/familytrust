"use server";

import { revalidatePath } from "next/cache";
import { verifyPartnerSession } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { sendPartnerCreditInviteEmail } from "@/lib/resend";
import { discountedUnitPriceCents, generateReferenceCode, type PartnerTier } from "@/lib/channelPartners";

export type ActionState = { success: boolean; error?: string } | null;

// The partner-portal side of §9.3 flow 1 — pairs with the admin "Confirm
// Payment Received" action in ../app/src/app/admin/channel-partners/
// actions.ts, which is what actually moves this to 'paid' and mints
// credits. Uses the plain session-bound client, not service-role: the
// "partner members can create own purchase requests" RLS policy
// (0018_channel_partners.sql) already scopes this insert to the caller's
// own channel_partner_id and forces status = 'awaiting_payment'.
export async function requestPurchase(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, channelPartnerId } = await verifyPartnerSession();
  if (!channelPartnerId) return { success: false, error: "No channel-partner business on this account." };

  const bundleType = String(formData.get("bundle_type"));
  const quantity = Number(formData.get("quantity"));
  if (!bundleType || !Number.isInteger(quantity) || quantity < 1) {
    return { success: false, error: "A valid bundle type and quantity are required." };
  }

  const { data: partner, error: partnerError } = await supabase
    .from("channel_partners")
    .select("current_tier")
    .eq("id", channelPartnerId)
    .single();
  if (partnerError || !partner) return { success: false, error: partnerError?.message ?? "Partner not found." };

  const tier = partner.current_tier as PartnerTier;
  const unitPriceCents = discountedUnitPriceCents(bundleType, tier);

  const { error } = await supabase.from("partner_credit_purchases").insert({
    channel_partner_id: channelPartnerId,
    bundle_type: bundleType,
    quantity,
    unit_price_cents: unitPriceCents,
    total_cents: unitPriceCents * quantity,
    tier_at_purchase: tier,
    reference_code: generateReferenceCode(),
  });
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard");
  return { success: true };
}

// The partner-portal side of §9.3 flow 2. Uses the service-role client —
// partner_credits deliberately has no partner-writable RLS policy
// (0018_channel_partners.sql: "issuing credits and inviting customers are
// both privileged, money-equivalent actions") — but channelPartnerId still
// comes from the verified session, not a client-supplied value, so a
// partner can only ever invite against their own credit balance.
export async function inviteCustomer(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { channelPartnerId } = await verifyPartnerSession();
  if (!channelPartnerId) return { success: false, error: "No channel-partner business on this account." };
  const admin = createServiceRoleClient();

  const bundleType = String(formData.get("bundle_type"));
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!bundleType || !email) return { success: false, error: "An email and bundle type are required." };

  const { data: partner, error: partnerError } = await admin
    .from("channel_partners")
    .select("business_name")
    .eq("id", channelPartnerId)
    .single();
  if (partnerError || !partner) return { success: false, error: partnerError?.message ?? "Partner not found." };

  const { data: credit, error: creditError } = await admin
    .from("partner_credits")
    .select("id")
    .eq("channel_partner_id", channelPartnerId)
    .eq("bundle_type", bundleType)
    .eq("status", "available")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (creditError) return { success: false, error: creditError.message };
  if (!credit) return { success: false, error: "No available credits of that bundle type." };

  const { error: updateError } = await admin
    .from("partner_credits")
    .update({ status: "invited", invited_email: email, invited_at: new Date().toISOString() })
    .eq("id", credit.id);
  if (updateError) return { success: false, error: updateError.message };

  try {
    await sendPartnerCreditInviteEmail(email, partner.business_name, bundleType);
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Invite email failed to send." };
  }

  revalidatePath("/dashboard");
  return { success: true };
}
