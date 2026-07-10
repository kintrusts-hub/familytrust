import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Every protected page/action in this app calls this rather than relying on
// proxy.ts alone — same reasoning as ../app/src/lib/dal.ts's verifySession:
// the proxy redirect is an optimistic UX check, this is the real one.
// Distinct from a *customer* session on kintrusts.com: same Supabase auth
// system (one project — §9.1), but "is this a partner" is answered by a
// channel_partner_members row, not a role column (see 0018's handle_new_user
// comment) — so a customer account with no membership row lands on
// /sign-up, not a blank/broken dashboard.
export async function verifyPartnerSession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/sign-in");

  const { data: membership } = await supabase
    .from("channel_partner_members")
    .select("channel_partner_id, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) redirect("/sign-up?error=no-partner-account");

  return { user, supabase, channelPartnerId: membership.channel_partner_id, role: membership.role };
}

export async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}
