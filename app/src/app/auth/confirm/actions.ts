"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type ConfirmType = "invite" | "signup" | "magiclink" | "recovery" | "email_change" | "email";

// Verifies the one-time token ONLY on an explicit user click (this runs on a
// POST from ./page.tsx's button) — never on a GET, so email link scanners
// can't consume it first. Same success/failure destinations the old route.ts
// used: `next` on success, /sign-in?error=auth otherwise.
export async function confirmToken(formData: FormData): Promise<void> {
  const tokenHash = String(formData.get("token_hash") || "");
  const type = String(formData.get("type") || "") as ConfirmType;
  let next = String(formData.get("next") || "/dashboard");
  if (!next.startsWith("/")) next = "/dashboard"; // only internal redirects

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) redirect(next);
  }

  redirect("/sign-in?error=auth");
}
