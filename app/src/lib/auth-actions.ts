"use server";

import { createClient } from "@/lib/supabase/server";

export type MagicLinkState = { error?: string; sent?: boolean } | undefined;

// Shared by /sign-in and /sign-up — both are the same underlying mechanism
// (Supabase creates the account automatically on first verification if it
// doesn't exist yet), just presented with different copy for the two
// mental models a user shows up with ("I'm new" vs "I have an account").
export async function sendMagicLink(
  _state: MagicLinkState,
  formData: FormData
): Promise<MagicLinkState> {
  const email = String(formData.get("email") || "").trim();
  if (!email) return { error: "Enter your email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
    },
  });

  if (error) return { error: error.message };
  return { sent: true };
}
