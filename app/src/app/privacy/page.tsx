import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Kintrusts",
  description: "How Kintrusts collects, uses, and protects your information.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-8">
      <div className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
        <strong>Draft — pending legal review.</strong> This page describes how Kintrusts is built
        to handle data today, but hasn&apos;t been reviewed by counsel and isn&apos;t yet in
        effect as a binding policy. Contact details below are placeholders pending confirmation.
      </div>

      <h1 className="brand-heading mb-2 text-3xl font-semibold">Privacy Policy</h1>
      <p className="text-muted mb-8 text-sm">Last updated: draft, not yet published.</p>

      <div className="space-y-8 text-base leading-relaxed">
        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">1. Introduction</h2>
          <p>
            Kintrusts (&ldquo;we,&rdquo; &ldquo;us&rdquo;) provides a guided, self-help tool for
            creating wills, trusts, and related estate-planning documents. This policy explains
            what information we collect when you use our service, how we use it, and the choices
            you have.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">2. Information We Collect</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Account information</strong> — your email address and password (stored in
              hashed form by our authentication provider, Supabase; we never see or store your
              raw password).
            </li>
            <li>
              <strong>Profile and household information</strong> — your name, and, if you invite a
              household member, the email address you invite.
            </li>
            <li>
              <strong>Document content</strong> — the information you enter into the
              questionnaire to generate your documents: names, addresses, relationships, asset
              descriptions, and similar estate-planning details.
            </li>
            <li>
              <strong>Payment information</strong> — handled entirely by our payment processor,
              Stripe. We receive confirmation that a payment succeeded, but we never receive or
              store your card number.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">3. How We Use Your Information</h2>
          <p>We use the information above to:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Generate the documents you request and let you save and resume your progress.</li>
            <li>Link household accounts you explicitly invite, so a spouse can complete their own documents.</li>
            <li>Process payment for the documents you choose to unlock.</li>
            <li>Communicate with you about your account, such as invite emails or password resets.</li>
          </ul>
          <p className="mt-2">We do not sell your information to third parties.</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">4. Where Your Data Is Stored</h2>
          <p>
            Your account and document data is stored with Supabase (database, authentication, and
            file storage) and payments are processed by Stripe. Both are established providers
            that encrypt data at rest and in transit as part of their infrastructure.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">5. Data Retention &amp; Deletion</h2>
          <p>
            You can delete an individual plan and its documents at any time from your dashboard.
            You can also request deletion of your entire account and associated data from
            Settings, which is honored after a short grace period to protect against accidental
            deletion.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">6. Cookies</h2>
          <p>
            We use only the essential cookies required to keep you signed in and to remember your
            light/dark theme preference — no third-party advertising or tracking cookies.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">7. Your Rights</h2>
          <p>
            You can access, correct, or delete your information at any time through your account,
            or by contacting us using the details below.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">8. Children&apos;s Privacy</h2>
          <p>Kintrusts is intended for adults creating their own estate-planning documents and is not directed to children under 18.</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">9. Changes to This Policy</h2>
          <p>We&apos;ll post any changes to this page and update the &ldquo;last updated&rdquo; date above.</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">10. Contact Us</h2>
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
