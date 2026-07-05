import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Data Access Layer — centralizes the real (DB-backed) auth check, per
// node_modules/next/dist/docs/01-app/02-guides/authentication.md. proxy.ts
// only does an optimistic cookie-based redirect; this is the check that
// actually matters and must be called from every Server Action / Route
// Handler / Server Component that touches user data, not just relied on
// via layouts (layouts don't re-run on client-side navigation).
export async function verifySession() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/sign-in");
  }

  return { user, supabase };
}

// Admin/staff gate — checks the profiles.role column (set manually via SQL
// today; there's no self-serve way to become an admin, deliberately).
// Redirects non-admins to /dashboard rather than exposing that /admin exists.
export async function requireAdmin() {
  const { user, supabase } = await verifySession();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  return { user, supabase };
}
