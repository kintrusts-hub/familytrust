import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | KinTrusts",
  description: "The terms that govern your use of KinTrusts.",
};

export default function TermsOfServicePage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-8">
      <div className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
        <strong>Draft — pending legal review.</strong> This page hasn&apos;t been reviewed by
        counsel and isn&apos;t yet in effect as a binding agreement. The governing-law and contact
        details below are placeholders pending confirmation.
      </div>

      <h1 className="brand-heading mb-2 text-3xl font-semibold">Terms of Service</h1>
      <p className="text-muted mb-8 text-sm">Last updated: draft, not yet published.</p>

      <div className="space-y-8 text-base leading-relaxed">
        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">1. Acceptance of Terms</h2>
          <p>
            By creating an account or using KinTrusts, you agree to these terms. If you don&apos;t
            agree, please don&apos;t use the service.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">2. Description of Service</h2>
          <p>
            KinTrusts is a self-help tool that guides you through creating your own estate-planning
            documents. KinTrusts is not a law firm, does not provide legal advice, and using it
            does not create an attorney-client relationship. The documents you generate are based
            on the information you provide — you&apos;re responsible for reviewing them and, where
            appropriate, having them reviewed by a licensed attorney in your state.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">3. Eligibility</h2>
          <p>You must be at least 18 years old and legally able to enter into a binding contract to use KinTrusts.</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">4. Your Account</h2>
          <p>
            You&apos;re responsible for keeping your login credentials secure and for all activity
            under your account. Tell us right away if you suspect unauthorized access.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">5. Fees &amp; Payment</h2>
          <p>
            The questionnaire is free to complete. A one-time fee, shown before you pay, unlocks
            your final, watermark-free documents. Payments are processed securely by Stripe.
            Refund requests can be sent to the contact below and are reviewed case by case.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">6. Intellectual Property</h2>
          <p>
            The KinTrusts questionnaire, templates, and site are our property. The documents
            generated from your own answers belong to you.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">7. No Legal Advice</h2>
          <p>
            Nothing on KinTrusts constitutes legal advice. Laws vary by state and change over
            time. For complex situations, or if you&apos;re unsure whether a document meets your
            needs, consult a licensed attorney in your state.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">8. Disclaimer &amp; Limitation of Liability</h2>
          <p>
            KinTrusts is provided &ldquo;as is,&rdquo; without warranties of any kind. To the
            fullest extent permitted by law, KinTrusts isn&apos;t liable for indirect, incidental,
            or consequential damages arising from your use of the service.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">9. Termination</h2>
          <p>
            You can delete your account at any time from Settings. We may suspend or terminate
            accounts that violate these terms.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">10. Governing Law</h2>
          <p>These terms are governed by the laws of [state to be confirmed].</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">11. Changes to These Terms</h2>
          <p>We&apos;ll post any changes to this page and update the &ldquo;last updated&rdquo; date above.</p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">12. Contact Us</h2>
          <p>
            Questions about these terms can be sent to{" "}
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
