import { redirectToRoleHome } from "@/lib/dal";
import { createClient } from "@/lib/supabase/server";
import { SignInForm } from "./sign-in-form";

export default async function SignInPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) await redirectToRoleHome(supabase, user.id);

  return <SignInForm />;
}
