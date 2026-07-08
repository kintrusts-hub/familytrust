import Link from "next/link";
import type { Metadata } from "next";
import { TRUSTS_BUNDLE_PRICE_CENTS } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "What Is a Living Trust? | KinTrusts",
  description:
    "What a revocable living trust actually does, what's included in a Trusts bundle, and the one step that makes or breaks it.",
};

const formatPrice = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "usd", minimumFractionDigits: 0 }).format(
    cents / 100
  );

export default function WhatIsATrustPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-8">
      <div>
        <Link href="/learn" className="text-muted text-sm underline">
          ← Learn
        </Link>
        <h1 className="brand-heading mt-2 text-3xl font-semibold">What Is a Living Trust?</h1>
      </div>

      <div className="space-y-6 text-base leading-relaxed">
        <section>
          <p>
            A revocable living trust is a legal arrangement you create during your lifetime to hold
            your property. You&apos;re typically the trustee — you keep full control of everything in
            it while you&apos;re alive and can change or revoke the trust at any time. When you die, the
            person you named as successor trustee distributes the property directly, without going
            through probate court.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">Why people set one up</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Avoid probate</strong> — property held in the trust passes to your
              beneficiaries directly, skipping the court process a will requires.
            </li>
            <li>
              <strong>Keep it private</strong> — probate records are public; a trust&apos;s terms
              generally aren&apos;t.
            </li>
            <li>
              <strong>Plan for incapacity</strong> — if you become unable to manage your affairs,
              your successor trustee can step in immediately, without a court needing to get
              involved.
            </li>
            <li>
              <strong>Faster access for beneficiaries</strong> — no waiting on court schedules
              before assets can be distributed.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">What&apos;s actually in a Trusts bundle</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Revocable Living Trust</strong> — the core document naming your trustee(s) and
              beneficiaries and stating how property is managed and distributed.
            </li>
            <li>
              <strong>Pour-Over Will</strong> — a backstop will that &ldquo;pours&rdquo; anything you
              forgot to move into the trust into it after you die, so it doesn&apos;t fall through the
              cracks.
            </li>
            <li>
              <strong>Certificate of Trust</strong> — a short summary you can hand to a bank or title
              company to prove the trust exists, without showing them its full, private terms.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">The part that actually matters most</h2>
          <p>
            A trust only controls property that&apos;s actually been retitled into its name — a deed
            for real estate, a retitled brokerage account, and so on. Signing the trust document
            alone doesn&apos;t move anything into it. This step, called <strong>funding the trust</strong>,
            is easy to skip and is the single most common reason DIY trusts fail to work the way
            people expect. Anything left unfunded falls back to your pour-over will — which still
            has to go through probate, defeating much of the point of having a trust in the first
            place.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">What a trust can&apos;t do</h2>
          <p>
            A revocable living trust doesn&apos;t reduce estate or income taxes for most people, and it
            offers no protection from your own creditors, since you still control the assets. It
            also isn&apos;t a substitute for the power of attorney and healthcare documents in a Wills
            bundle — those cover personal and medical decisions, which a trust doesn&apos;t address at
            all.
          </p>
        </section>
      </div>

      <div className="module-panel mt-2 flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="brand-heading font-semibold">Start your Trusts bundle</h2>
          <p className="text-muted text-sm">
            Free to complete — {formatPrice(TRUSTS_BUNDLE_PRICE_CENTS)} to unlock your final
            documents.
          </p>
        </div>
        <Link href="/sign-up" className="btn-primary text-sm whitespace-nowrap">
          Get started
        </Link>
      </div>

      <p className="text-muted text-xs">
        This is general information, not personalized legal advice. Rules vary by state — KinTrusts
        applies your state&apos;s specific requirements when you build your documents.
      </p>
    </main>
  );
}
