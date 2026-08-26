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
  const referralCode = String(formData.get("referral_code") || "").trim();
  // Populated by the Turnstile widget (components/turnstile.tsx) — Supabase's
  // Attack Protection enforces this on the signup grant too, not just sign-in
  // (confirmed by probing /auth/v1/signup directly: it 400s with
  // captcha_failed when this is missing). Sign-up didn't render the widget
  // until this was caught while building the Channel Partner Program's
  // partner-app, which shares this same Supabase project.
  const captchaToken = String(formData.get("cf-turnstile-response") || "");

  if (!email) return { error: "Enter your email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { referral_code: referralCode || undefined }, captchaToken },
  });
  if (error) {
    if (error.message.toLowerCase().includes("captcha")) {
      return { error: "Verification expired — refresh the page and try again." };
    }
    return { error: error.message };
  }

  // Supabase deliberately returns neither an error nor a session for an
  // already-registered, already-confirmed email (anti-enumeration — it
  // won't reveal via an error message that the address is taken). The
  // documented way to detect this case anyway is an empty identities array
  // on the returned (dummy) user, without which a repeat signup just
  // silently no-ops and looks like a bug rather than "you already have an
  // account."
  if (data.user && data.user.identities?.length === 0) {
    return { error: "This email already has an account — try signing in instead." };
  }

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
  // Populated by the Turnstile widget (components/turnstile.tsx) once
  // solved. Supabase's Attack Protection setting is what actually verifies
  // this against Cloudflare — this app never talks to Cloudflare directly.
  const captchaToken = String(formData.get("cf-turnstile-response") || "");

  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: { captchaToken },
  });
  if (error) {
    // Turnstile's token can still expire between the button becoming
    // enabled (see components/turnstile.tsx) and this request landing —
    // Supabase's raw message for that isn't something a user can act on.
    if (error.message.toLowerCase().includes("captcha")) {
      return { error: "Verification expired — refresh the page and try again." };
    }
    return { error: error.message };
  }

  await redirectToRoleHome(supabase, data.user.id);
}
