"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";

export type ActionState = { success: boolean; error?: string } | null;

// Invites a brand-new director account — same inviteUserByEmail pattern as
// inviteAttorney/inviteStaffMember (lib/invite-actions.ts): the directors +
// director_members rows are created by handle_new_user() once the invite is
// accepted (0025_channel_partner_directors.sql), not here.
//
// redirectTo points the invite email at partner.kintrusts.com instead of
// this app — a director belongs on the partner portal, not the main app's
// customer dashboard. Requires the Supabase "Invite user" email template to
// build its link from {{ .RedirectTo }} (falls back to {{ .SiteURL }} when
// unset, so this doesn't affect inviteHouseholdMember/inviteStaffMember/
// inviteAttorney, none of which pass redirectTo) — see SETUP.md.
export async function inviteDirector(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const admin = createServiceRoleClient();

  const email = String(formData.get("email") || "").trim();
  const businessName = String(formData.get("business_name") || "").trim();
  const overrideCommissionPercent = String(formData.get("override_commission_percent") || "").trim();
  if (!email || !businessName) return { success: false, error: "Email and business name are required." };

  const partnerSiteUrl = process.env.NEXT_PUBLIC_PARTNER_SITE_URL ?? "https://partner.kintrusts.com";

  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: partnerSiteUrl,
    data: {
      invited_director_business_name: businessName,
      invited_director_override_commission_percent: overrideCommissionPercent || undefined,
    },
  });
  if (error) return { success: false, error: error.message };

  return { success: true };
}

// Shared by addExistingUserAsDirector and promoteChannelPartnerToDirector —
// both know the exact user_id already (one from an email lookup, the other
// from a channel_partner_members row), so this just does the two inserts.
async function createDirectorForUser(
  admin: ReturnType<typeof createServiceRoleClient>,
  userId: string,
  businessName: string,
  overrideCommissionPercent: number
): Promise<ActionState> {
  const { data: director, error: directorError } = await admin
    .from("directors")
    .insert({ business_name: businessName, override_commission_percent: overrideCommissionPercent })
    .select()
    .single();
  if (directorError || !director) return { success: false, error: directorError?.message ?? "Could not create director." };

  const { error: memberError } = await admin
    .from("director_members")
    .insert({ director_id: director.id, user_id: userId, role: "owner" });
  if (memberError) return { success: false, error: memberError.message };

  return { success: true };
}

// Links an EXISTING partner-app user (e.g. a channel-partner owner who
// should also be a director) as a director — no invite email, since they
// already have a login. auth.users isn't a queryable PostgREST table (no
// server-side email filter on listUsers), so this is the same
// listUsers({ perPage: 1000 }) + in-memory match workaround already used by
// admin/customers/page.tsx.
export async function addExistingUserAsDirector(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const admin = createServiceRoleClient();

  const email = String(formData.get("email") || "").trim().toLowerCase();
  const businessName = String(formData.get("business_name") || "").trim();
  const overrideCommissionPercent = Number(formData.get("override_commission_percent")) || 5;
  if (!email || !businessName) return { success: false, error: "Email and business name are required." };

  const { data: userList, error: listError } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (listError) return { success: false, error: listError.message };
  const user = userList.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) return { success: false, error: "No existing account found with that email." };

  const result = await createDirectorForUser(admin, user.id, businessName, overrideCommissionPercent);
  if (result?.success) revalidatePath("/admin/directors");
  return result;
}

// Same as addExistingUserAsDirector, but for an already-known channel
// partner (button on their admin detail page) — the owning user_id comes
// straight from their channel_partner_members row, no email re-entry and no
// risk of promoting the wrong person by typo.
export async function promoteChannelPartnerToDirector(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireAdmin();
  const admin = createServiceRoleClient();

  const partnerId = String(formData.get("partner_id") || "").trim();
  const businessName = String(formData.get("business_name") || "").trim();
  const overrideCommissionPercent = Number(formData.get("override_commission_percent")) || 5;
  if (!partnerId || !businessName) return { success: false, error: "Business name is required." };

  const { data: member, error: memberError } = await admin
    .from("channel_partner_members")
    .select("user_id")
    .eq("channel_partner_id", partnerId)
    .eq("role", "owner")
    .maybeSingle();
  if (memberError) return { success: false, error: memberError.message };
  if (!member) return { success: false, error: "This partner has no owner account to promote." };

  const result = await createDirectorForUser(admin, member.user_id, businessName, overrideCommissionPercent);
  if (result?.success) {
    revalidatePath("/admin/directors");
    revalidatePath(`/admin/channel-partners/${partnerId}`);
  }
  return result;
}

export async function setDirectorStatus(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const directorId = String(formData.get("director_id"));
  const status = String(formData.get("status"));
  if (status !== "active" && status !== "suspended" && status !== "rejected") throw new Error("Invalid status");

  const { error } = await admin.from("directors").update({ status }).eq("id", directorId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin/directors");
  revalidatePath(`/admin/directors/${directorId}`);
}

export async function setOverrideCommissionPercent(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const directorId = String(formData.get("director_id"));
  const percent = Number(formData.get("override_commission_percent"));
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error("Override commission percent must be between 0 and 100");
  }

  const { error } = await admin
    .from("directors")
    .update({ override_commission_percent: percent })
    .eq("id", directorId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/directors/${directorId}`);
}

// A partner belongs to at most one director — reassigning just overwrites
// channel_partners.director_id, no unassign step needed first.
export async function assignPartnerToDirector(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const directorId = String(formData.get("director_id"));
  const partnerId = String(formData.get("partner_id"));
  if (!partnerId) throw new Error("A partner is required");

  const { error } = await admin.from("channel_partners").update({ director_id: directorId }).eq("id", partnerId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/directors/${directorId}`);
  revalidatePath(`/admin/channel-partners/${partnerId}`);
}

export async function unassignPartnerFromDirector(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const directorId = String(formData.get("director_id"));
  const partnerId = String(formData.get("partner_id"));

  const { error } = await admin.from("channel_partners").update({ director_id: null }).eq("id", partnerId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/directors/${directorId}`);
  revalidatePath(`/admin/channel-partners/${partnerId}`);
}

// "Team Lead" (no parent) / "Director" (has child directors) are UI
// labels derived from tree position, not stored roles — see
// directors/page.tsx. This assigns the self-referencing parent_director_id
// added in 0034_partner_program_flat_referral_and_hierarchy.sql, capped at
// one level deep (a director with a parent can never itself become a
// parent) — enforced here in the app layer rather than a DB constraint,
// same pattern as the 0-100 percent checks below.
export async function assignParentDirector(formData: FormData): Promise<void> {
  await requireAdmin();
  const admin = createServiceRoleClient();
  const directorId = String(formData.get("director_id"));
  const parentDirectorId = String(formData.get("parent_director_id") || "").trim();

  if (!parentDirectorId) {
    const { error } = await admin.from("directors").update({ parent_director_id: null }).eq("id", directorId);
    if (error) throw new Error(error.message);
    revalidatePath(`/admin/directors/${directorId}`);
    return;
  }

  if (parentDirectorId === directorId) throw new Error("A director can't be their own parent.");

  const { data: proposedParent, error: parentError } = await admin
    .from("directors")
    .select("parent_director_id")
    .eq("id", parentDirectorId)
    .single();
  if (parentError || !proposedParent) throw new Error(parentError?.message ?? "Parent director not found");
  if (proposedParent.parent_director_id) {
    throw new Error("That director already reports to someone else — only one level of hierarchy is supported.");
  }

  const { count: childCount } = await admin
    .from("directors")
    .select("id", { count: "exact", head: true })
    .eq("parent_director_id", directorId);
  if (childCount && childCount > 0) {
    throw new Error("This director already has their own team reporting to them — only one level of hierarchy is supported.");
  }

  const { error } = await admin
    .from("directors")
    .update({ parent_director_id: parentDirectorId })
    .eq("id", directorId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/directors/${directorId}`);
  revalidatePath(`/admin/directors/${parentDirectorId}`);
  revalidatePath("/admin/directors");
}

// The one manual, recurring task this ledger requires — an admin has paid
// this director out off-platform and is recording that it happened; there's
// no Stripe/Zelle reference to match against, this just marks it paid.
export async function markCommissionPaid(formData: FormData): Promise<void> {
  const { user } = await requireAdmin();
  const admin = createServiceRoleClient();
  const payoutId = String(formData.get("payout_id"));
  const directorId = String(formData.get("director_id"));

  const { data: payout, error: payoutError } = await admin
    .from("director_commission_payouts")
    .select("status")
    .eq("id", payoutId)
    .single();
  if (payoutError || !payout) throw new Error(payoutError?.message ?? "Payout not found");
  if (payout.status !== "unpaid") throw new Error("Payout is not unpaid");

  const { error } = await admin
    .from("director_commission_payouts")
    .update({ status: "paid", paid_by: user.id, paid_at: new Date().toISOString() })
    .eq("id", payoutId);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/directors/${directorId}`);
}
