"use server";

import { createClient } from "@/lib/supabase/server";

export type ResetRequestState = { error?: string; sent?: boolean } | undefined;

// The resulting email uses the token_hash pattern (src/app/auth/confirm),
// same as invites — requires the "Reset Password" email template to link
// there with type=recovery&next=/set-password (see SETUP.md).
export async function requestPasswordReset(
  _state: ResetRequestState,
  formData: FormData
): Promise<ResetRequestState> {
  const email = String(formData.get("email") || "").trim();
  if (!email) return { error: "Enter your email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) return { error: error.message };
  return { sent: true };
}
