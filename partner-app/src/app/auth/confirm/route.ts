import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Mirrors ../app/src/app/auth/confirm/route.ts — same token_hash flow, own
// app since Supabase's invite/recovery links need to land on whichever app
// the invite was meant for (see the "Invite user" email template note in
// SETUP.md and inviteDirector/inviteTeamPartner's redirectTo).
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
