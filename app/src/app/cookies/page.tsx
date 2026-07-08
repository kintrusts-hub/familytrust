import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy | Kintrusts",
  description: "What cookies and local storage Kintrusts uses, and why.",
};

export default function CookiePolicyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-8">
      <div className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
        <strong>Draft — pending legal review.</strong> This page describes how Kintrusts is built
        to use cookies today, but hasn&apos;t been reviewed by counsel and isn&apos;t yet in
        effect as a binding policy.
      </div>

      <h1 className="brand-heading mb-2 text-3xl font-semibold">Cookie Policy</h1>
      <p className="text-muted mb-8 text-sm">Last updated: draft, not yet published.</p>

      <div className="space-y-8 text-base leading-relaxed">
        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">1. What This Covers</h2>
          <p>
            This page explains the cookies and browser storage Kintrusts uses. We keep this list
            deliberately short — Kintrusts doesn&apos;t run advertising or third-party tracking of
            any kind.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">2. Essential Cookies</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Authentication session</strong> — set by our authentication provider,
              Supabase, when you sign in. It&apos;s what keeps you signed in as you move between
              pages, and is required for the service to work. It&apos;s removed when you sign out
              or it expires.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">3. Local Storage (Not a Cookie)</h2>
          <p>
            Your light/dark theme preference is remembered using your browser&apos;s local
            storage, not a cookie — it never leaves your device or gets sent to our servers.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">4. What We Don&apos;t Use</h2>
          <p>
            No advertising cookies, no third-party analytics or tracking pixels, and no
            cross-site tracking of any kind.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">5. Managing Cookies</h2>
          <p>
            Most browsers let you block or delete cookies in their settings. Since the only
            cookie we set is required to keep you signed in, blocking it will sign you out and
            may prevent the service from working.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">6. Changes to This Policy</h2>
          <p>We&apos;ll post any changes to this page and update the &ldquo;last updated&rdquo; date above.</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">7. Contact Us</h2>
          <p>
            Questions about this policy can be sent to{" "}
            <a href="mailto:support@kintrusts.com" className="underline">
              support@kintrusts.com
            </a>{" "}
            or through our{" "}
            <a href="/contact" className="underline">
              contact page
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
