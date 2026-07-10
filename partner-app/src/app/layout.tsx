import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/dal";
import { Footer } from "@/components/footer";
import { Logo } from "@/components/logo";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "KinTrusts Partner Portal",
  description: "Buy KinTrusts Wills & Trusts bundles in bulk and gift or resell them to your customers.",
};

// Same one-shared-shell layout pattern as ../app/src/app/layout.tsx, trimmed
// to a single inline header (no Header component ported — this app has far
// fewer pages/no theme toggle button yet, still respects system dark/light
// via ThemeProvider's enableSystem) but the same Footer, so the two apps
// read as one product.
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col items-center px-4 py-8 sm:px-10 sm:py-16">
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <div className="module-panel app-shell flex w-full max-w-5xl flex-1 flex-col overflow-hidden">
            <header className="flex items-center justify-between border-b px-6 py-4" style={{ borderColor: "var(--color-border)" }}>
              <div className="flex items-center gap-2">
                <Logo />
                <span className="text-muted hidden text-xs font-semibold tracking-wide uppercase sm:inline">
                  Partner Portal
                </span>
              </div>
              {user ? (
                <form action={signOut}>
                  <button type="submit" className="text-muted text-sm underline">
                    Sign out
                  </button>
                </form>
              ) : (
                <Link href="/sign-in" className="text-muted text-sm underline">
                  Sign in
                </Link>
              )}
            </header>
            <div className="flex flex-1 flex-col">{children}</div>
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
