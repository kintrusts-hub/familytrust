"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type SetPasswordState = { error?: string } | undefined;

// Mirrors ../app/src/app/set-password/actions.ts — reached after
// auth/confirm's verifyOtp already establishes a session, so updateUser()
// just needs that active session, not a password challenge. Simpler than
// the main app's version: no role-based redirect branching, this app only
// ever has one destination.
export async function setPassword(_state: SetPasswordState, formData: FormData): Promise<SetPasswordState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired — request a new invite link." };

  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirm") || "");

  if (password.length < 8) return { error: "Password must be at least 8 characters." };
  if (password !== confirm) return { error: "Passwords do not match." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };

  redirect("/dashboard");
}
