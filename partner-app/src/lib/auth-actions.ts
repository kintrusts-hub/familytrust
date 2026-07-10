"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = { error?: string; message?: string } | undefined;

// captchaToken is populated by the Turnstile widget (components/turnstile.tsx)
// once solved — Supabase's Attack Protection setting (project-wide, shared
// with ../app) is what actually verifies it against Cloudflare; this app
// never talks to Cloudflare directly. Required on *every* password grant/
// signup call for this Supabase project, not just sign-in — confirmed by
// probing /auth/v1/signup directly, which is what caught this app's own
// sign-up/sign-in being broken before this widget was wired in.
function turnstileError(message: string): string {
  return message.toLowerCase().includes("captcha")
    ? "Verification expired — refresh the page and try again."
    : message;
}

// The channel_partner_business_name metadata key is what
// 0018_channel_partners.sql's handle_new_user trigger checks to create a
// channel_partners + channel_partner_members row instead of the customer
// auto-household (§9.1 decision 3) — this is the one thing that makes this
// a *partner* signup instead of a plain customer one.
export async function signUpWithPassword(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const businessName = String(formData.get("business_name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");
  const captchaToken = String(formData.get("cf-turnstile-response") || "");

  if (!businessName) return { error: "Enter your business name." };
  if (!email) return { error: "Enter your email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { channel_partner_business_name: businessName }, captchaToken },
  });
  if (error) return { error: turnstileError(error.message) };

  // Supabase deliberately returns neither an error nor a session for an
  // already-registered, already-confirmed email (anti-enumeration — it
  // won't reveal via an error message that the address is taken). The
  // documented way to detect this case anyway is an empty identities array
  // on the returned (dummy) user. Without this check, a repeat signup just
  // silently no-ops and looks like a bug rather than "you already have an
  // account."
  if (data.user && data.user.identities?.length === 0) {
    return { error: "This email already has an account — try signing in instead." };
  }

  if (!data.session) {
    return { message: "Check your email to confirm your account before signing in." };
  }

  redirect("/dashboard");
}

export async function signInWithPassword(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const captchaToken = String(formData.get("cf-turnstile-response") || "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password, options: { captchaToken } });
  if (error) return { error: turnstileError(error.message) };

  redirect("/dashboard");
}
