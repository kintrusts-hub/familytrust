import Link from "next/link";
import type { Metadata } from "next";
import { WILLS_BUNDLE_PRICE_CENTS } from "@/lib/stripe";

export const metadata: Metadata = {
  title: "What Is a Will? | Kintrusts",
  description:
    "What a last will and testament actually does, what happens if you die without one, and what's included in a Wills bundle.",
};

const formatPrice = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "usd", minimumFractionDigits: 0 }).format(
    cents / 100
  );

export default function WhatIsAWillPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-8">
      <div>
        <Link href="/learn" className="text-muted text-sm underline">
          ← Learn
        </Link>
        <h1 className="brand-heading mt-2 text-3xl font-semibold">What Is a Will?</h1>
      </div>

      <div className="space-y-6 text-base leading-relaxed">
        <section>
          <p>
            A last will and testament is a legal document that gives you the final say over what
            happens to your property after you die. It lets you name who receives your belongings,
            who should raise your minor children if needed, and who&apos;s responsible for carrying all
            of that out.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">Why you need one</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>You decide who gets what</strong> — specific items to specific people, and
              everything else (the &ldquo;residue&rdquo;) to whoever you name.
            </li>
            <li>
              <strong>You name a guardian</strong> for any minor children, rather than leaving that
              decision to a court.
            </li>
            <li>
              <strong>You choose an executor</strong> — the person responsible for filing paperwork,
              paying debts, and distributing what&apos;s left according to your wishes.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">What happens if you don&apos;t have one</h2>
          <p>
            If you die without a will, state law decides for you. This is called{" "}
            <strong>intestate succession</strong> — a fixed formula, different in every state, that
            divides your property among relatives in a set order regardless of what you actually
            would have wanted. A stepchild you raised, a longtime partner you never married, or a
            friend who mattered to you can all be left with nothing, simply because the formula
            doesn&apos;t account for them.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">What&apos;s actually in a Wills bundle</h2>
          <p className="mb-3">
            A will by itself only covers what happens after you die. Most people also want coverage
            for decisions made <em>while they&apos;re still alive</em> but unable to speak for themselves
            — which is why a complete bundle includes four more documents:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>Durable Power of Attorney</strong> — names someone to handle your finances and
              legal affairs if you can&apos;t.
            </li>
            <li>
              <strong>Healthcare Power of Attorney</strong> — names someone to make medical decisions
              on your behalf if you&apos;re unable to.
            </li>
            <li>
              <strong>Advance Directive</strong> — states your own wishes about life-sustaining
              treatment, so your family isn&apos;t left guessing.
            </li>
            <li>
              <strong>HIPAA Authorization</strong> — lets the people you choose actually get medical
              updates from your doctors, which providers otherwise can&apos;t share even with close
              family.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">What a will can&apos;t do</h2>
          <p>
            A will doesn&apos;t avoid probate — the court process that validates a will and oversees the
            estate — and probate records are public. It also has no effect while you&apos;re alive; if
            you become incapacitated, your will doesn&apos;t help, which is exactly the gap the power of
            attorney and healthcare documents above are for. If avoiding probate or planning for
            incapacity matters more to you, a living trust may be worth a closer look — see{" "}
            <Link href="/learn/wills-vs-trusts" className="underline">
              Will vs. Trust
            </Link>
            .
          </p>
        </section>
      </div>

      <div className="module-panel mt-2 flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="brand-heading font-semibold">Start your Wills bundle</h2>
          <p className="text-muted text-sm">
            Free to complete — {formatPrice(WILLS_BUNDLE_PRICE_CENTS)} to unlock your final documents.
          </p>
        </div>
        <Link href="/sign-up" className="btn-primary text-sm whitespace-nowrap">
          Get started
        </Link>
      </div>

      <p className="text-muted text-xs">
        This is general information, not personalized legal advice. Rules vary by state — Kintrusts
        applies your state&apos;s specific requirements when you build your documents.
      </p>
    </main>
  );
}
