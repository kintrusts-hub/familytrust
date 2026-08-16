"use server";

import { revalidatePath } from "next/cache";
import { verifySession, requireAdmin } from "@/lib/dal";
import { createServiceRoleClient } from "@/lib/supabase/server";

// Both actions use the service-role client throughout, after verifying the
// caller server-side — households/household_members/profiles have no INSERT
// policy for regular users (household creation is meant to happen only
// through this controlled invite path, not arbitrary client-side inserts),
// and inviteUserByEmail requires the service role key regardless.

// Primary customer invites a household member (WILLS_REQUIREMENTS.md §11
// hybrid model). Creates a household for the inviter if they don't have one
// yet (marking them 'primary'), then invites the given email with metadata
// that the 0006 signup trigger reads to auto-link them as a 'member'.
export async function inviteHouseholdMember(formData: FormData) {
  const { user } = await verifySession();
  const email = String(formData.get("email") || "").trim();
  if (!email) throw new Error("Email is required");

  const admin = createServiceRoleClient();

  const { data: membership } = await admin
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .maybeSingle();

  let householdId = membership?.household_id as string | undefined;

  if (!householdId) {
    const { data: household, error } = await admin.from("households").insert({}).select().single();
    if (error || !household) throw new Error(error?.message ?? "Could not create household");
    householdId = household.id;

    const { error: memberError } = await admin
      .from("household_members")
      .insert({ household_id: householdId, user_id: user.id, role: "primary" });
    if (memberError) throw new Error(memberError.message);
  }

  // No redirectTo here — the destination (/set-password) is hardcoded into
  // the "Invite user" email template itself (see SETUP.md), so every
  // invited user ends up setting a password and becomes a normal
  // password-based account, same as self-serve signups.
  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    data: {
      invited_household_id: householdId,
      invited_household_role: "member",
    },
  });
  if (inviteError) throw new Error(inviteError.message);

  // Record the invite so it's visible (pending/accepted, resend, cancel) —
  // previously nothing tracked this beyond Supabase Auth's own opaque
  // invited-user record, which the app's own UI has no visibility into.
  const { error: recordError } = await admin
    .from("household_invites")
    .insert({ household_id: householdId, email, invited_by: user.id });
  if (recordError) throw new Error(recordError.message);

  revalidatePath("/settings");
}

// Re-sends the same invite email — Supabase's inviteUserByEmail is safe to
// call again for an email that hasn't confirmed yet (it refreshes the same
// underlying invited user rather than erroring), so this just re-fires it
// and bumps invited_at.
export async function resendInvite(formData: FormData) {
  const { user } = await verifySession();
  const inviteId = String(formData.get("invite_id"));

  const admin = createServiceRoleClient();
  const { data: invite } = await admin
    .from("household_invites")
    .select("id, household_id, email")
    .eq("id", inviteId)
    .eq("status", "pending")
    .maybeSingle();
  if (!invite) throw new Error("Invite not found");

  const { data: membership } = await admin
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .eq("household_id", invite.household_id)
    .maybeSingle();
  if (!membership) throw new Error("Not authorized");

  const { error } = await admin.auth.admin.inviteUserByEmail(invite.email, {
    data: { invited_household_id: invite.household_id, invited_household_role: "member" },
  });
  if (error) throw new Error(error.message);

  await admin
    .from("household_invites")
    .update({ invited_at: new Date().toISOString() })
    .eq("id", inviteId);

  revalidatePath("/settings");
}

// Only removes our own tracking row, not the underlying (still-unconfirmed)
// Supabase Auth account — leaving that alone is harmless, and if the same
// email gets invited again later, inviteUserByEmail refreshes it rather
// than erroring, same as resend above.
export async function cancelInvite(formData: FormData) {
  const { user } = await verifySession();
  const inviteId = String(formData.get("invite_id"));

  const admin = createServiceRoleClient();
  const { data: invite } = await admin
    .from("household_invites")
    .select("household_id")
    .eq("id", inviteId)
    .maybeSingle();
  if (!invite) throw new Error("Invite not found");

  const { data: membership } = await admin
    .from("household_members")
    .select("household_id")
    .eq("user_id", user.id)
    .eq("household_id", invite.household_id)
    .maybeSingle();
  if (!membership) throw new Error("Not authorized");

  const { error } = await admin.from("household_invites").delete().eq("id", inviteId);
  if (error) throw new Error(error.message);

  revalidatePath("/settings");
}

// Admin invites a staff member — metadata sets profiles.role = 'admin' at
// signup via the same trigger, rather than needing a manual SQL update like
// the founder's own account required.
export async function inviteStaffMember(formData: FormData) {
  await requireAdmin();
  const email = String(formData.get("email") || "").trim();
  if (!email) throw new Error("Email is required");

  const admin = createServiceRoleClient();
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { invited_role: "admin" },
  });
  if (error) throw new Error(error.message);
}

// Admin invites an attorney — bar number and licensed states are supplied
// here, by the admin, not entered by the attorney at signup. That's
// deliberate: 0021_certification_required_for_approval.sql's approval
// trigger trusts licensed_states to actually reflect a checked license, and
// letting an invitee self-report it would defeat that. handle_new_user()
// (0022_attorney_invites.sql) reads this same metadata to create the
// attorneys row once the invite is accepted.
export async function inviteAttorney(formData: FormData) {
  await requireAdmin();
  const email = String(formData.get("email") || "").trim();
  const fullName = String(formData.get("full_name") || "").trim();
  const barNumber = String(formData.get("bar_number") || "").trim();
  const licensedStates = formData.getAll("licensed_states").map(String).filter(Boolean);

  if (!email || !fullName || !barNumber) {
    throw new Error("Email, full name, and bar number are required");
  }
  if (!licensedStates.length) throw new Error("Select at least one licensed state");

  const admin = createServiceRoleClient();
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: {
      invited_attorney_full_name: fullName,
      invited_attorney_bar_number: barNumber,
      invited_attorney_licensed_states: licensedStates.join(","),
    },
  });
  if (error) throw new Error(error.message);
}
