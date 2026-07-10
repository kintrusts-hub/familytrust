"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthFormState = { error?: string; message?: string } | undefined;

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

  if (!businessName) return { error: "Enter your business name." };
  if (!email) return { error: "Enter your email address." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { channel_partner_business_name: businessName } },
  });
  if (error) return { error: error.message };

  if (!data.session) {
    return { message: "Check your email to confirm your account before signing in." };
  }

  redirect("/dashboard");
}

// No Turnstile here yet, unlike ../app/src/lib/auth-actions.ts's sign-in —
// see this app's README "what's still missing" list. Add it before this
// signup is linked anywhere public.
export async function signInWithPassword(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  if (!email || !password) return { error: "Enter your email and password." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };

  redirect("/dashboard");
}
