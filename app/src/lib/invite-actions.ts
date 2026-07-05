"use server";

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

  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/dashboard`,
    data: {
      invited_household_id: householdId,
      invited_household_role: "member",
    },
  });
  if (inviteError) throw new Error(inviteError.message);
}

// Admin invites a staff member — metadata sets profiles.role = 'admin' at
// signup via the same 0006 trigger, rather than needing a manual SQL update
// like the founder's own account required.
export async function inviteStaffMember(formData: FormData) {
  await requireAdmin();
  const email = String(formData.get("email") || "").trim();
  if (!email) throw new Error("Email is required");

  const admin = createServiceRoleClient();
  const { error } = await admin.auth.admin.inviteUserByEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm?next=/admin`,
    data: { invited_role: "admin" },
  });
  if (error) throw new Error(error.message);
}
