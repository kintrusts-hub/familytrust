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

  // A director who is themselves still pending/rejected/suspended can't yet
  // recruit — same gate their own invited partners sit behind.
  const { data: me } = await admin.from("directors").select("status").eq("id", directorId).single();
  if (me?.status !== "active") {
    return { success: false, error: "Your account must be approved before inviting partners." };
  }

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

// A Director recruits a Team Lead under them — the director-tier equivalent
// of inviteTeamPartner. handle_new_user (0035_director_invites_team_leads.sql)
// reads invited_parent_director_id to create the new directors row already
// pointing at this Director and landing it 'pending', in their own approval
// queue. Guarded so the depth-2 cap holds: only a top-level ('parent_director_id'
// null), already-active Director may invite Team Leads — a Team Lead invites
// partners, not more Team Leads. Admin can still create/approve any director.
export async function inviteTeamLead(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { directorId } = await verifyPartnerSession();
  if (!directorId) return { success: false, error: "Only a Director can invite Team Leads." };
  const admin = createServiceRoleClient();

  const { data: me, error: meError } = await admin
    .from("directors")
    .select("parent_director_id, status")
    .eq("id", directorId)
    .single();
  if (meError || !me) return { success: false, error: meError?.message ?? "Director not found." };
  if (me.status !== "active") {
    return { success: false, error: "Your account must be approved before inviting Team Leads." };
  }
  if (me.parent_director_id) {
    return { success: false, error: "A Team Lead can invite partners, not Team Leads." };
  }

  const email = String(formData.get("email") || "").trim();
  const businessName = String(formData.get("business_name") || "").trim();
  if (!email || !businessName) return { success: false, error: "Email and business name are required." };

  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: process.env.NEXT_PUBLIC_SITE_URL ?? "https://partner.kintrusts.com",
    data: {
      invited_director_business_name: businessName,
      invited_parent_director_id: directorId,
    },
  });
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/director");
  return { success: true };
}

// A Director approves a Team Lead they invited — same direct-reports-only
// rule as approveTeamPartner: the Team Lead's parent_director_id must equal
// the caller's own directorId (from the verified session, never the form).
// Admin can approve any director from the admin panel regardless of parent.
export async function approveTeamLead(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { directorId } = await verifyPartnerSession();
  if (!directorId) return { success: false, error: "Only a Director can approve Team Leads." };
  const admin = createServiceRoleClient();

  const teamLeadId = String(formData.get("team_lead_id") || "").trim();
  if (!teamLeadId) return { success: false, error: "A Team Lead is required." };

  const { data: teamLead, error: tlError } = await admin
    .from("directors")
    .select("parent_director_id, status")
    .eq("id", teamLeadId)
    .single();
  if (tlError || !teamLead) return { success: false, error: tlError?.message ?? "Team Lead not found." };
  if (teamLead.parent_director_id !== directorId) return { success: false, error: "Not your Team Lead." };
  if (teamLead.status !== "pending") return { success: false, error: "Team Lead is not pending approval." };

  const { error } = await admin.from("directors").update({ status: "active" }).eq("id", teamLeadId);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/director");
  return { success: true };
}

// Declines a pending Team Lead — mirrors rejectTeamPartner, same parent-only
// ownership check as approveTeamLead.
export async function rejectTeamLead(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { directorId } = await verifyPartnerSession();
  if (!directorId) return { success: false, error: "Only a Director can reject Team Leads." };
  const admin = createServiceRoleClient();

  const teamLeadId = String(formData.get("team_lead_id") || "").trim();
  if (!teamLeadId) return { success: false, error: "A Team Lead is required." };

  const { data: teamLead, error: tlError } = await admin
    .from("directors")
    .select("parent_director_id, status")
    .eq("id", teamLeadId)
    .single();
  if (tlError || !teamLead) return { success: false, error: tlError?.message ?? "Team Lead not found." };
  if (teamLead.parent_director_id !== directorId) return { success: false, error: "Not your Team Lead." };
  if (teamLead.status !== "pending") return { success: false, error: "Team Lead is not pending approval." };

  const { error } = await admin.from("directors").update({ status: "rejected" }).eq("id", teamLeadId);
  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard/director");
  return { success: true };
}
