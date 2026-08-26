"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { sendPartnerCreditInviteEmail } from "@/lib/resend";
import {
  discountedUnitPriceCents,
  effectiveTierMidYear,
  generateReferenceCode,
  generateRedemptionCode,
  generateReferralCode,
  lockedInTierEnteringYear,
  unitsPurchasedInYear,
  type PartnerTier,
} from "@/lib/channelPartners";

export type ActionState = { success: boolean; error?: string } | null;

// There's no self-serve partner signup on partner.kintrusts.com yet (§9.1 —
// not built), so this is how a channel partner actually gets into the
// system today: an admin records the business here. current_tier defaults
// to 'bronze' at the table level, same as a brand-new self-signed-up
// partner would.
export async function createChannelPartner(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const admin = createServiceRoleClient();

  const businessName = String(formData.get("business_name") || "").trim();
  if (!businessName) return { success: false, error: "Business name is required." };

  const { error } = await admin.from("channel_partners").insert({
    business_name: businessName,
    contact_name: String(formData.get("contact_name") || "").trim() || null,
    contact_phone: String(formData.get("contact_phone") || "").trim() || null,
    primary_state: String(formData.get("primary_state") || "").trim() || null,
    primary_city: String(formData.get("primary_city") || "").trim() || null,
    referral_code: generateReferralCode(),
  });
  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/channel-partners");
  return { success: true };
}

export async function setPartnerStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const partnerId = String(formData.get("partner_id"));
  const status = String(formData.get("status"));
  if (status !== "active" && status !== "suspended") throw new Error("Invalid status");

  const { error } = await admin.from("channel_partners").update({ status }).eq("id", partnerId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/channel-partners");
  revalidatePath(`/admin/channel-partners/${partnerId}`);
}

// A self-signed-up partner (0027_partner_approval_and_director_invites.sql)
// starts 'pending' — this is the general admin approval path, available for
// every pending partner regardless of who recruited them. Directors get
// their own narrower version of this (approveTeamPartner in partner-app's
// dashboard/actions.ts) scoped to only the partners they invited, but
// nothing is hidden from admin — this stays available as the override.
export async function approveChannelPartner(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const partnerId = String(formData.get("partner_id"));

  const { data: partner, error: partnerError } = await admin
    .from("channel_partners")
    .select("status")
    .eq("id", partnerId)
    .single();
  if (partnerError || !partner) throw new Error(partnerError?.message ?? "Partner not found");
  if (partner.status !== "pending") throw new Error("Partner is not pending approval");

  const { error } = await admin.from("channel_partners").update({ status: "active" }).eq("id", partnerId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/channel-partners");
  revalidatePath(`/admin/channel-partners/${partnerId}`);
}

// Declines a pending signup instead of leaving it stuck forever — kept as a
// distinct status rather than deleted, so there's an audit trail. Mirrors
// approveChannelPartner exactly except for the target status.
export async function rejectChannelPartner(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const partnerId = String(formData.get("partner_id"));

  const { data: partner, error: partnerError } = await admin
    .from("channel_partners")
    .select("status")
    .eq("id", partnerId)
    .single();
  if (partnerError || !partner) throw new Error(partnerError?.message ?? "Partner not found");
  if (partner.status !== "pending") throw new Error("Partner is not pending approval");

  const { error } = await admin.from("channel_partners").update({ status: "rejected" }).eq("id", partnerId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/channel-partners");
  revalidatePath(`/admin/channel-partners/${partnerId}`);
}

// Records a bulk-buy request at the partner's *current* tier discount
// (§9.2: locked in at request time, not retroactively repriced). Stands in
// for the partner-portal "buy credits" flow (§9.4) until that exists —
// same admin-records-it-for-now pattern as createChannelPartner above.
export async function createPurchaseRequest(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const admin = createServiceRoleClient();

  const partnerId = String(formData.get("partner_id"));
  const bundleType = String(formData.get("bundle_type"));
  const quantity = Number(formData.get("quantity"));
  if (!partnerId || !bundleType || !Number.isInteger(quantity) || quantity < 1) {
    return { success: false, error: "A valid bundle type and quantity are required." };
  }

  const { data: partner, error: partnerError } = await admin
    .from("channel_partners")
    .select("current_tier")
    .eq("id", partnerId)
    .single();
  if (partnerError || !partner) return { success: false, error: partnerError?.message ?? "Partner not found." };

  const tier = partner.current_tier as PartnerTier;
  const unitPriceCents = discountedUnitPriceCents(bundleType, tier);

  const { error } = await admin.from("partner_credit_purchases").insert({
    channel_partner_id: partnerId,
    bundle_type: bundleType,
    quantity,
    unit_price_cents: unitPriceCents,
    total_cents: unitPriceCents * quantity,
    tier_at_purchase: tier,
    reference_code: generateReferenceCode(),
  });
  if (error) return { success: false, error: error.message };

  revalidatePath(`/admin/channel-partners/${partnerId}`);
  return { success: true };
}

// The one genuinely manual, recurring task the Zelle/ACH payment model
// requires (§9.3 flow 1 / §9.4): admin has matched an incoming transfer to
// this purchase's reference_code by hand. Marks the purchase paid, mints one
// partner_credits row per unit bought, and recomputes the partner's tier —
// mid-year upgrades apply immediately and can't fall back until next Jan 1
// (§9 decision log), which effectiveTierMidYear enforces since
// unitsPurchasedInYear only ever grows within a year.
export async function confirmPurchase(formData: FormData): Promise<void> {
  const { user } = await requireAdmin();
  const admin = createServiceRoleClient();
  const purchaseId = String(formData.get("purchase_id"));

  const { data: purchase, error: purchaseError } = await admin
    .from("partner_credit_purchases")
    .select("id, channel_partner_id, bundle_type, quantity, status")
    .eq("id", purchaseId)
    .single();
  if (purchaseError || !purchase) throw new Error(purchaseError?.message ?? "Purchase not found");
  if (purchase.status !== "awaiting_payment") throw new Error("Purchase is not awaiting payment");

  const confirmedAt = new Date();

  const { error: updateError } = await admin
    .from("partner_credit_purchases")
    .update({ status: "paid", confirmed_by: user.id, confirmed_at: confirmedAt.toISOString() })
    .eq("id", purchaseId);
  if (updateError) throw new Error(updateError.message);

  const creditRows = Array.from({ length: purchase.quantity }, () => ({
    channel_partner_id: purchase.channel_partner_id,
    purchase_id: purchase.id,
    bundle_type: purchase.bundle_type,
    redemption_code: generateRedemptionCode(),
  }));
  const { error: creditsError } = await admin.from("partner_credits").insert(creditRows);
  if (creditsError) throw new Error(creditsError.message);

  const year = confirmedAt.getFullYear();
  const [lockedInTier, ytdUnits] = await Promise.all([
    lockedInTierEnteringYear(admin, purchase.channel_partner_id, year),
    unitsPurchasedInYear(admin, purchase.channel_partner_id, year),
  ]);
  const effectiveTier = effectiveTierMidYear(lockedInTier, ytdUnits);

  const { error: tierHistoryError } = await admin.from("channel_partner_tier_history").upsert(
    {
      channel_partner_id: purchase.channel_partner_id,
      year,
      units_purchased: ytdUnits,
      tier: effectiveTier,
      changed_at: confirmedAt.toISOString(),
    },
    { onConflict: "channel_partner_id,year" }
  );
  if (tierHistoryError) throw new Error(tierHistoryError.message);

  const { error: tierError } = await admin
    .from("channel_partners")
    .update({ current_tier: effectiveTier })
    .eq("id", purchase.channel_partner_id);
  if (tierError) throw new Error(tierError.message);

  revalidatePath(`/admin/channel-partners/${purchase.channel_partner_id}`);
  revalidatePath("/admin/channel-partners");
}

// Distribution via email invite (§9.3 flow 2), standing in for the
// partner-portal "invite customers" composer until it exists. Picks the
// oldest available credit of the requested bundle type rather than letting
// the admin choose one directly — individual credits are fungible within a
// (partner, bundle_type) pair, nothing distinguishes one from another before
// it's invited.
export async function inviteCustomer(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const admin = createServiceRoleClient();

  const partnerId = String(formData.get("partner_id"));
  const bundleType = String(formData.get("bundle_type"));
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!partnerId || !bundleType || !email) {
    return { success: false, error: "An email and bundle type are required." };
  }

  const { data: partner, error: partnerError } = await admin
    .from("channel_partners")
    .select("business_name")
    .eq("id", partnerId)
    .single();
  if (partnerError || !partner) return { success: false, error: partnerError?.message ?? "Partner not found." };

  const { data: credit, error: creditError } = await admin
    .from("partner_credits")
    .select("id")
    .eq("channel_partner_id", partnerId)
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
    // Credit is already reserved for this email even if the send failed —
    // resending is just re-running this same action, not a data-integrity
    // problem, so surface the error rather than rolling back the reservation.
    return { success: false, error: err instanceof Error ? err.message : "Invite email failed to send." };
  }

  revalidatePath(`/admin/channel-partners/${partnerId}`);
  return { success: true };
}

export async function setReferralCommissionPercent(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const partnerId = String(formData.get("partner_id"));
  const percent = Number(formData.get("referral_commission_percent"));
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error("Referral commission percent must be between 0 and 100");
  }

  const { error } = await admin
    .from("channel_partners")
    .update({ referral_commission_percent: percent })
    .eq("id", partnerId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/channel-partners/${partnerId}`);
}

// The one manual, recurring task this ledger requires — same
// "admin has matched an off-platform payout by hand" pattern as
// markCommissionPaid in admin/directors/actions.ts.
export async function markReferralCommissionPaid(formData: FormData): Promise<void> {
  const { user } = await requireAdmin();
  const admin = createServiceRoleClient();
  const commissionId = String(formData.get("commission_id"));
  const partnerId = String(formData.get("partner_id"));

  const { data: commission, error: commissionError } = await admin
    .from("channel_partner_referral_commissions")
    .select("status")
    .eq("id", commissionId)
    .single();
  if (commissionError || !commission) throw new Error(commissionError?.message ?? "Commission not found");
  if (commission.status !== "unpaid") throw new Error("Commission is not unpaid");

  const { error } = await admin
    .from("channel_partner_referral_commissions")
    .update({ status: "paid", paid_by: user.id, paid_at: new Date().toISOString() })
    .eq("id", commissionId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/channel-partners/${partnerId}`);
}
