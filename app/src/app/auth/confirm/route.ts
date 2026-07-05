import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles token_hash-based confirmation links. Needed specifically for
// invite links: Supabase's inviteUserByEmail doesn't support the PKCE flow
// that /auth/callback expects (the inviting and accepting browsers are
// different, so PKCE's security model doesn't apply — see
// src/lib/invite-actions.ts). Requires the Supabase "Invite user" email
// template to link here with token_hash + type instead of the default
// {{ .ConfirmationURL }} — see SETUP.md for the exact template change.
type ConfirmType = "invite" | "signup" | "magiclink" | "recovery" | "email_change" | "email";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as ConfirmType | null;
  const next = searchParams.get("next") ?? "/dashboard";

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/sign-in?error=auth`);
}
