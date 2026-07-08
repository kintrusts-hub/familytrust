import Link from "next/link";
import type { Metadata } from "next";
import {
  WILLS_BUNDLE_PRICE_CENTS,
  TRUSTS_BUNDLE_PRICE_CENTS,
} from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Will vs. Trust: Which Do You Need? | KinTrusts",
  description:
    "The real differences between a will and a living trust, when each one makes sense, and why many people end up with both.",
};

const formatPrice = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "usd", minimumFractionDigits: 0 }).format(
    cents / 100
  );

const COMPARISON = [
  { label: "Takes effect", will: "Only after you die", trust: "Immediately, while you're alive" },
  { label: "Goes through probate", will: "Yes", trust: "No, for anything funded into it" },
  { label: "Public or private", will: "Becomes public record", trust: "Stays private" },
  { label: "Covers incapacity", will: "No — needs a separate POA", trust: "Yes, via your successor trustee" },
  { label: "Setup effort", will: "Simpler — one document", trust: "More involved — must be funded" },
  { label: "Typical cost here", will: formatPrice(WILLS_BUNDLE_PRICE_CENTS), trust: formatPrice(TRUSTS_BUNDLE_PRICE_CENTS) },
];

export default function WillsVsTrustsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-8">
      <div>
        <Link href="/learn" className="text-muted text-sm underline">
          ← Learn
        </Link>
        <h1 className="brand-heading mt-2 text-3xl font-semibold">Will vs. Trust: Which Do You Need?</h1>
      </div>

      <div className="space-y-6 text-base leading-relaxed">
        <section>
          <p>
            In one sentence: a will says what happens to your things after you die and only works
            through probate court; a living trust can manage your things while you&apos;re alive,
            during incapacity, and after you die, without probate — at the cost of more setup work.
            Neither one is simply &ldquo;better&rdquo; — the right choice depends on what you own and
            what you&apos;re optimizing for.
          </p>
        </section>

        <section>
          <h2 className="brand-heading mb-3 text-xl font-semibold">Side by side</h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--color-border)" }}>
                  <th className="py-2 pr-3 text-left font-semibold"></th>
                  <th className="py-2 pr-3 text-left font-semibold">Will</th>
                  <th className="py-2 text-left font-semibold">Living Trust</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.label} style={{ borderBottom: "1px solid var(--color-border)" }}>
                    <td className="text-muted py-2 pr-3">{row.label}</td>
                    <td className="py-2 pr-3">{row.will}</td>
                    <td className="py-2">{row.trust}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">A will is usually enough if</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Your estate is relatively simple, without significant real estate to manage.</li>
            <li>Avoiding probate isn&apos;t a priority for you or your family.</li>
            <li>You want the least amount of paperwork to maintain going forward.</li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">A trust is usually worth it if</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>You own real estate, especially in more than one state.</li>
            <li>You want your family to avoid probate&apos;s cost, delay, and public record.</li>
            <li>You want a plan that also covers incapacity, not just death.</li>
          </ul>
        </section>

        <section>
          <h2 className="brand-heading mb-2 text-xl font-semibold">You can have both</h2>
          <p>
            Every Trusts bundle already includes a pour-over will as a backstop, so a trust and a
            will aren&apos;t an either/or choice — the will simply catches anything you didn&apos;t get around
            to formally moving into the trust. Many people start with a Wills bundle and add a trust
            later once they have real estate or other reasons to want probate avoided.
          </p>
        </section>
      </div>

      <div className="module-panel mt-2 grid gap-4 p-5 sm:grid-cols-2">
        <div>
          <h2 className="brand-heading font-semibold">Start with a Wills bundle</h2>
          <p className="text-muted mb-3 text-sm">{formatPrice(WILLS_BUNDLE_PRICE_CENTS)}, one time.</p>
          <Link href="/sign-up" className="btn-secondary inline-block text-sm">
            Get started
          </Link>
        </div>
        <div>
          <h2 className="brand-heading font-semibold">Start with a Trusts bundle</h2>
          <p className="text-muted mb-3 text-sm">{formatPrice(TRUSTS_BUNDLE_PRICE_CENTS)}, one time.</p>
          <Link href="/sign-up" className="btn-secondary inline-block text-sm">
            Get started
          </Link>
        </div>
      </div>

      <p className="text-muted text-xs">
        This is general information, not personalized legal advice. Rules vary by state — KinTrusts
        applies your state&apos;s specific requirements when you build your documents.
      </p>
    </main>
  );
}
