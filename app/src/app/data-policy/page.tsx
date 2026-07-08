import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Data Policy | Kintrusts",
  description: "What data Kintrusts processes, who processes it, and how it's retained and secured.",
};

export default function DataPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-8">
      <div className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
        <strong>Draft — pending legal review.</strong> This page describes how Kintrusts is built
        to handle data today, but hasn&apos;t been reviewed by counsel and isn&apos;t yet in
        effect as a binding policy. It complements, and shouldn&apos;t be read in place of, our{" "}
        <a href="/privacy" className="underline">
          Privacy Policy
        </a>
        .
      </div>

      <h1 className="brand-heading mb-2 text-3xl font-semibold">Data Policy</h1>
      <p className="text-muted mb-8 text-sm">Last updated: draft, not yet published.</p>

      <div className="space-y-8 text-base leading-relaxed">
        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">1. Scope</h2>
          <p>
            This page describes, at a more technical level than our Privacy Policy, the
            categories of data Kintrusts processes, who processes it on our behalf, and how long
            it&apos;s retained.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">2. Categories of Data</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Account data</strong> — email address, hashed password, role.</li>
            <li><strong>Household data</strong> — invited members&apos; email addresses and household linkage.</li>
            <li><strong>Document content</strong> — names, addresses, relationships, asset descriptions, and other answers you enter to generate your documents.</li>
            <li><strong>Payment records</strong> — order amount, status, and a reference ID from Stripe. We never receive or store your card number.</li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">3. Who Processes It</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Supabase</strong> — our database, authentication, and file storage provider. Hosts all account and document data.</li>
            <li><strong>Stripe</strong> — our payment processor. Handles your card details directly; we never see them.</li>
          </ul>
          <p className="mt-2">We don&apos;t use any other sub-processors today.</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">4. Data Retention</h2>
          <p>
            Your data is retained for as long as your account is active. Deleting an individual
            plan removes that plan&apos;s documents. Deleting your account removes your data after
            a short grace period, intended to protect against accidental deletion.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">5. Data Security</h2>
          <p>
            Data is encrypted in transit (HTTPS) and at rest, as part of our providers&apos;
            infrastructure. Access to your documents is restricted to your own account through
            database-level access rules, not just application-level checks.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">6. Your Rights</h2>
          <p>
            You can access, correct, export, or delete your data at any time through your
            account, or by contacting us using the details below.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">7. Changes to This Policy</h2>
          <p>We&apos;ll post any changes to this page and update the &ldquo;last updated&rdquo; date above.</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">8. Contact Us</h2>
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
