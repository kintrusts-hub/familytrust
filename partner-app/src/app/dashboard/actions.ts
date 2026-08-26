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
    .select("current_tier, status")
    .eq("id", channelPartnerId)
    .single();
  if (partnerError || !partner) return { success: false, error: partnerError?.message ?? "Partner not found." };
  if (partner.status !== "active") return { success: false, error: "Your account is pending approval." };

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
    .select("business_name, status")
    .eq("id", channelPartnerId)
    .single();
  if (partnerError || !partner) return { success: false, error: partnerError?.message ?? "Partner not found." };
  if (partner.status !== "active") return { success: false, error: "Your account is pending approval." };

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

// Lets a Director recruit his own team instead of every partner having to
// go through admin by hand — same inviteUserByEmail pattern as
// admin/directors/actions.ts's inviteDirector, but scoped to the calling
// director's own directorId (from the verified session, not a
// client-supplied value). handle_new_user() (0027_partner_approval_and_
// director_invites.sql) reads invited_by_director_id to pre-assign the new
// partner to this director and land them 'pending' — same gate a plain
// public self-signup gets, just pre-attributed to him.
export async function inviteTeamPartner(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { directorId } = await verifyPartnerSession();
  if (!directorId) return { success: false, error: "Only a director can invite team partners." };
  const admin = createServiceRoleClient();

  const email = String(formData.get("email") || "").trim();
  const businessName = String(formData.get("business_name") || "").trim();
  if (!email || !businessName) return { success: false, error: "Email and business name are required." };

  // redirectTo keeps this app's own invites from landing on the main app's
  // customer dashboard — same fix as inviteDirector
  // (app/src/app/admin/directors/actions.ts), see SETUP.md. Falls back to
  // the hardcoded prod URL since NEXT_PUBLIC_SITE_URL wasn't read anywhere
  // in this app before now and may not be configured on Vercel yet.
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: process.env.NEXT_PUBLIC_SITE_URL ?? "https://partner.kintrusts.com",
    data: {
      channel_partner_business_name: businessName,
      invited_by_director_id: directorId,
    },
  });
  if (error) return { success: false, error: error.message };

  return { success: true };
}

// A director can only ever approve a partner he's the one assigned to —
// verified server-side against the session's own directorId, not just
// trusted from the form, same pattern as channelPartnerId-scoped writes
// above. Admin retains the same approval power for every partner regardless
// of who recruited them (approveChannelPartner, admin/channel-partners/
// actions.ts) — this is a narrower, delegated fast path, not a replacement.
export async function approveTeamPartner(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { directorId } = await verifyPartnerSession();
  if (!directorId) return { success: false, error: "Only a director can approve team partners." };
  const admin = createServiceRoleClient();

  const partnerId = String(formData.get("partner_id") || "").trim();
  if (!partnerId) return { success: false, error: "A partner is required." };

  const { data: partner, error: partnerError } = await admin
    .from("channel_partners")
    .select("director_id, status")
    .eq("id", partnerId)
    .single();
  if (partnerError || !partner) return { success: false, error: partnerError?.message ?? "Partner not found." };
  if (partner.director_id !== directorId) return { success: false, error: "Not your team member." };
  if (partner.status !== "pending") return { success: false, error: "Partner is not pending approval." };

  const { error } = await admin.from("channel_partners").update({ status: "active" }).eq("id", partnerId);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/director");
  return { success: true };
}

// Declines a pending recruit instead of leaving them stuck forever — same
// director-ownership check as approveTeamPartner, mirrored exactly except
// for the target status. Admin retains the same reject power for every
// partner regardless of who recruited them (rejectChannelPartner,
// admin/channel-partners/actions.ts).
export async function rejectTeamPartner(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { directorId } = await verifyPartnerSession();
  if (!directorId) return { success: false, error: "Only a director can reject team partners." };
  const admin = createServiceRoleClient();

  const partnerId = String(formData.get("partner_id") || "").trim();
  if (!partnerId) return { success: false, error: "A partner is required." };

  const { data: partner, error: partnerError } = await admin
    .from("channel_partners")
    .select("director_id, status")
    .eq("id", partnerId)
    .single();
  if (partnerError || !partner) return { success: false, error: partnerError?.message ?? "Partner not found." };
  if (partner.director_id !== directorId) return { success: false, error: "Not your team member." };
  if (partner.status !== "pending") return { success: false, error: "Partner is not pending approval." };

  const { error } = await admin.from("channel_partners").update({ status: "rejected" }).eq("id", partnerId);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/director");
  return { success: true };
}
