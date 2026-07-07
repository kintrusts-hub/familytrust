"use server";

import { revalidatePath } from "next/cache";
import { verifySession } from "@/lib/dal";

export type ActionState = { success: boolean } | null;

export type PasswordActionState = { success?: boolean; error?: string } | null;

// Only writes first_name/last_name — the profiles table's column-level
// GRANT (see supabase/migrations/0009_profile_names.sql) would reject an
// attempt to write any other column (like role) from this connection
// regardless of what gets passed here, but keeping the update narrow here
// too avoids relying on that as the only guardrail.
export async function saveProfile(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const { user, supabase } = await verifySession();
  const firstName = String(formData.get("first_name") || "").trim();
  const lastName = String(formData.get("last_name") || "").trim();

  const { error } = await supabase
    .from("profiles")
    .update({ first_name: firstName || null, last_name: lastName || null })
    .eq("id", user.id);
  if (error) throw new Error(error.message);

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { success: true };
}

// Re-verifies the current password via signInWithPassword before allowing
// the change — updateUser() alone only needs an active session, but a
// settings-page password change should confirm the person at the keyboard
// actually knows the current password (e.g. a session left open on a
// shared computer shouldn't be enough on its own to lock the real owner
// out).
export async function changePassword(
  _prevState: PasswordActionState,
  formData: FormData
): Promise<PasswordActionState> {
  const { user, supabase } = await verifySession();
  const currentPassword = String(formData.get("current_password") || "");
  const newPassword = String(formData.get("new_password") || "");
  const confirmPassword = String(formData.get("confirm_password") || "");

  if (newPassword.length < 8) return { error: "New password must be at least 8 characters." };
  if (newPassword !== confirmPassword) return { error: "New passwords do not match." };
  if (!user.email) return { error: "Your account has no email on file." };

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword,
  });
  if (verifyError) return { error: "Current password is incorrect." };

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) return { error: error.message };

  return { success: true };
}
