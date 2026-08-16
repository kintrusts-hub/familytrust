import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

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

export type AttorneyProfile = {
  id: string;
  fullName: string;
  barNumber: string;
  licensedStates: string[];
};

// Legal-rules review gate — lets in either a full admin (sees every state,
// same as before) or a licensed attorney (attorneys row present, scoped to
// their own licensedStates only — enforced by callers, not here, since what
// "scoped" means differs between the state index and a single state's
// page). Unlike requireAdmin(), this doesn't redirect based on role alone;
// callers use the returned isAdmin/attorney to decide what's visible.
export async function requireAdminOrAttorney() {
  const { user, supabase } = await verifySession();

  const [{ data: profile }, { data: attorneyRow }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).single(),
    supabase
      .from("attorneys")
      .select("id, full_name, bar_number, licensed_states")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const isAdmin = profile?.role === "admin";
  const attorney: AttorneyProfile | null = attorneyRow
    ? {
        id: attorneyRow.id,
        fullName: attorneyRow.full_name,
        barNumber: attorneyRow.bar_number,
        licensedStates: attorneyRow.licensed_states ?? [],
      }
    : null;

  if (!isAdmin && !attorney) {
    redirect("/dashboard");
  }

  return { user, supabase, isAdmin, attorney };
}

// Shared by sign-in, sign-up, and set-password — after establishing a
// session, admins land on /admin, everyone else lands on /dashboard.
// Throws Next.js's internal redirect signal; never actually returns.
export async function redirectToRoleHome(supabase: SupabaseClient, userId: string): Promise<never> {
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).single();
  redirect(profile?.role === "admin" ? "/admin" : "/dashboard");
}

export async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/sign-in");
}
