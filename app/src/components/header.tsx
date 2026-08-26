import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/dal";
import { ThemeToggle } from "@/components/theme-toggle";
import { MobileNav } from "@/components/mobile-nav";
import { Logo } from "@/components/logo";

// Server Component — reads auth state directly (not verifySession(), which
// would redirect signed-out visitors away from public pages like the
// landing page). Renders on every page via the root layout.
export async function Header() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let role: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    role = profile?.role ?? null;
  }

  return (
    <header className="relative" style={{ borderBottom: "1px solid var(--color-border)" }}>
      <div className="flex items-center justify-between px-6 py-4">
        <Logo />

        <nav className="hidden items-center gap-5 text-sm sm:flex">
          <Link href="/learn" className="hover:underline">
            Learn
          </Link>
          <Link href="/pricing" className="hover:underline">
            Pricing
          </Link>
          <a href="https://partner.kintrusts.com" target="_blank" rel="noopener noreferrer" className="hover:underline">
            Partners
          </a>
          {user ? (
            <>
              <Link href="/dashboard" className="hover:underline">
                Dashboard
              </Link>
              <Link href="/settings" className="hover:underline">
                Settings
              </Link>
              {role === "admin" && (
                <Link href="/admin" className="hover:underline">
                  Admin
                </Link>
              )}
              <form action={signOut}>
                <button type="submit" className="text-muted hover:underline">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link href="/sign-in" className="btn-primary text-sm">
              Sign in
            </Link>
          )}
          <ThemeToggle />
        </nav>

        <div className="flex items-center gap-3 sm:hidden">
          <ThemeToggle />
          <MobileNav isAuthed={Boolean(user)} isAdmin={role === "admin"} signOutAction={signOut} />
        </div>
      </div>
    </header>
  );
}
