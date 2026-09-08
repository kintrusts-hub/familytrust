"use server";

import { revalidatePath } from "next/cache";
import { verifyPartnerSession } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";

export type ActionState = { success: boolean; error?: string } | null;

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
