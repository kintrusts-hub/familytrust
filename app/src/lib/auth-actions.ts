"use server";

import { createClient } from "@/lib/supabase/server";
import { redirectToRoleHome } from "@/lib/dal";

export type AuthFormState = { error?: string; message?: string } | undefined;

// Confirmation email uses the token_hash pattern (src/app/auth/confirm) —
// same mechanism as invites/recovery, requires the "Confirm signup" email
// template to be updated (SETUP.md). If "Confirm email" is disabled in
// Supabase's Auth settings, signUp returns a session immediately instead
// and this template never gets used.
export async function signUpWithPassword(
  _state: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (!email) return { error: "Enter your email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { error: error.message };

  if (!data.session) {
    return { message: "Check your email to confirm your account before signing in." };
  }

  await redirectToRoleHome(supabase, data.user!.id);
}

export async function signInWithPassword(
  _state: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");

  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  await redirectToRoleHome(supabase, data.user.id);
}
