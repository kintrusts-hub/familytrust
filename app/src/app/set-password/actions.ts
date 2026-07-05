"use server";

import { verifySession, redirectToRoleHome } from "@/lib/dal";

export type SetPasswordState = { error?: string } | undefined;

// Used after both invite-acceptance and password-recovery links (both land
// here via /auth/confirm, which already establishes a session via
// verifyOtp) — updateUser() just needs an active session, not a password
// challenge, since the token_hash step already proved identity.
export async function setPassword(
  _state: SetPasswordState,
  formData: FormData
): Promise<SetPasswordState> {
  const { user, supabase } = await verifySession();
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  await redirectToRoleHome(supabase, user.id);
}
