"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { generateReferralCode } from "@/lib/channelPartners";

export type ActionState = { success: boolean; error?: string } | null;

// Lets an admin record a channel partner directly, alongside the self-serve
// signup flow on partner.kintrusts.com (handle_new_user()) — both paths
// land in the same table.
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
