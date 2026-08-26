import { redirectToRoleHome } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { SignUpForm } from "./sign-up-form";

// An already-signed-in user landing here previously just saw the blank form
// again with no indication anything was wrong — signUp() against an
// already-registered email returns neither an error nor a session
// (Supabase's anti-enumeration behavior), which reads as "nothing
// happened." Sending a live session straight to its role home sidesteps
// that confusing case (same fix applied to partner-app after hitting this
// exact scenario testing the Channel Partner Program's signup).
export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) await redirectToRoleHome(supabase, user.id);

  const { ref } = await searchParams;
  return <SignUpForm referralCode={ref} />;
}
