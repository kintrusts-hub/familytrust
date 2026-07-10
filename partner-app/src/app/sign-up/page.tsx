import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignUpForm } from "./sign-up-form";

// An already-signed-in user landing here (e.g. after signup already
// succeeded once, or clicking a stale bookmark) previously just saw the
// blank form again with no indication anything was wrong — signUp() against
// an already-registered email returns neither an error nor a session
// (Supabase's anti-enumeration behavior), which reads as "nothing happened."
// Redirecting a live session straight to the dashboard sidesteps that
// confusing case entirely.
export default async function SignUpPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/dashboard");

  return <SignUpForm />;
}
