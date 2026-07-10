import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignUpForm } from "./sign-up-form";

// An already-signed-in *partner* landing here (e.g. after signup already
// succeeded once, or clicking a stale bookmark) previously just saw the
// blank form again with no indication anything was wrong — signUp() against
// an already-registered email returns neither an error nor a session
// (Supabase's anti-enumeration behavior), which reads as "nothing happened."
// Redirecting a live session straight to the dashboard sidesteps that.
//
// Deliberately checks for a channel_partner_members row, not just "is
// authenticated" — dal.ts's verifyPartnerSession sends an authenticated
// user with *no* membership row here (?error=no-partner-account) precisely
// so they can sign up. A blind "authenticated -> /dashboard" redirect would
// bounce that exact user straight back to /dashboard, which bounces them
// straight back here: an infinite loop (this shipped once and was caught
// by testing it live).
export default async function SignUpPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: membership } = await supabase
      .from("channel_partner_members")
      .select("channel_partner_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (membership) redirect("/dashboard");
  }

  return <SignUpForm />;
}
