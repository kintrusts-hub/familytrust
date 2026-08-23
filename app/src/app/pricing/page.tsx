import Link from "next/link";
import type { Metadata } from "next";
import { DocumentIcon } from "@/components/document-icons";
import {
  WILLS_BUNDLE_PRICE_CENTS,
  WILLS_BUNDLE_COUPLE_PRICE_CENTS,
  TRUSTS_BUNDLE_PRICE_CENTS,
  TRUSTS_BUNDLE_COUPLE_PRICE_CENTS,
} from "@/lib/stripe";

export const metadata: Metadata = {
  title: "Pricing | KinTrusts",
  description:
    "Compare the Wills bundle and Trusts bundle, see exactly which documents each one includes, and what single and couple pricing costs.",
};

const formatPrice = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "usd", minimumFractionDigits: 0 }).format(
    cents / 100
  );

const BUNDLES = [
  {
    id: "wills",
    name: "Wills bundle",
    tagline: "The essentials — covers what happens after you're gone and while you're incapacitated.",
    single: WILLS_BUNDLE_PRICE_CENTS,
    couple: WILLS_BUNDLE_COUPLE_PRICE_CENTS,
    coupleNote: "for you and your spouse",
    documents: [
      { type: "last_will", label: "Last Will and Testament" },
      { type: "durable_poa", label: "Durable Power of Attorney" },
      { type: "healthcare_poa", label: "Healthcare Power of Attorney" },
      { type: "advance_directive", label: "Advance Directive" },
      { type: "hipaa_authorization", label: "HIPAA Authorization" },
    ],
    learnHref: "/learn/what-is-a-will",
  },
  {
    id: "trusts",
    name: "Trusts bundle",
    tagline: "Avoids probate and covers incapacity — best if you own real estate or want privacy.",
    single: TRUSTS_BUNDLE_PRICE_CENTS,
    couple: TRUSTS_BUNDLE_COUPLE_PRICE_CENTS,
    coupleNote: "as a single joint trust for you and your spouse",
    documents: [
      { type: "rlt", label: "Revocable Living Trust" },
      { type: "pour_over_will", label: "Pour-Over Will" },
      { type: "certificate_of_trust", label: "Certificate of Trust" },
      { type: "personal_property_assignment", label: "Bill of Transfer" },
      { type: "healthcare_poa", label: "Healthcare Power of Attorney" },
      { type: "advance_directive", label: "Advance Directive" },
      { type: "durable_poa", label: "Durable (Financial) Power of Attorney" },
      { type: "hipaa_authorization", label: "HIPAA Authorization" },
    ],
    learnHref: "/learn/what-is-a-trust",
  },
];

const FAQ = [
  {
    q: "Is this a subscription?",
    a: "No. Each bundle is a single flat fee, paid once. There's no recurring charge and nothing to cancel.",
  },
  {
    q: "When do I actually pay?",
    a: "You can complete the entire questionnaire and preview your draft documents for free. You're only charged when you're ready to finalize and download the watermark-free, final versions.",
  },
  {
    q: "How does couple pricing work?",
    a: "For the Wills bundle, you and your spouse each build your own plan and pay once for both instead of twice. For the Trusts bundle, you can instead choose a single joint trust that names you both as co-grantors from the start — one shared trust, one price, though each spouse still gets their own pour-over will.",
  },
  {
    q: "Can I get both bundles?",
    a: "Yes. Every Trusts bundle already includes a pour-over will as a backstop, but many people still start with a Wills bundle and add a Trusts bundle later once they acquire real estate or want to avoid probate.",
  },
  {
    q: "Is pricing the same in every state?",
    a: "Yes — the price is flat nationwide, even though the documents themselves are built to your state's specific witnessing and execution requirements.",
  },
];

export default function PricingPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-10 p-8">
      <div className="text-center">
        <h1 className="brand-heading text-3xl font-semibold sm:text-4xl">Pricing</h1>
        <p className="text-muted mx-auto mt-2 max-w-md text-base">
          One flat price, paid once, per bundle. No subscriptions, no surprise renewals.
        </p>
      </div>

      <section className="grid gap-6 sm:grid-cols-2">
        {BUNDLES.map((bundle) => (
          <div key={bundle.id} className="module-panel flex flex-col p-6">
            <h2 className="brand-heading text-xl font-semibold">{bundle.name}</h2>
            <p className="text-muted mt-1 mb-5 min-h-11 text-sm">{bundle.tagline}</p>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
                {formatPrice(bundle.single)}
              </span>
              <span className="text-muted text-sm">single</span>
            </div>
            <div
              className="text-muted mt-3 pb-5 text-sm"
              style={{ borderBottom: "1px dashed var(--color-border)" }}
            >
              Or{" "}
              <strong style={{ color: "var(--color-foreground)", fontVariantNumeric: "tabular-nums" }}>
                {formatPrice(bundle.couple)}
              </strong>{" "}
              {bundle.coupleNote}
            </div>

            <ul className="my-5 flex-1 space-y-3">
              {bundle.documents.map((doc) => (
                <li key={doc.type} className="flex items-center gap-3 text-sm">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                    style={{ background: "var(--color-background-elevated)", color: "var(--color-accent)" }}
                  >
                    <DocumentIcon documentType={doc.type} className="h-4 w-4" />
                  </span>
                  {doc.label}
                </li>
              ))}
            </ul>

            <div className="mt-auto flex items-center gap-4">
              <Link href="/sign-up" className="btn-primary text-sm">
                Start for free
              </Link>
              <Link href={bundle.learnHref} className="text-sm underline">
                Learn more
              </Link>
            </div>
          </div>
        ))}
      </section>

      <section className="module-panel p-6 text-center">
        <h2 className="brand-heading text-lg font-semibold">Not sure which one you need?</h2>
        <p className="text-muted mx-auto mt-1 max-w-md text-sm">
          See a side-by-side comparison of what a will and a living trust each actually do.
        </p>
        <Link href="/learn/wills-vs-trusts" className="btn-secondary mt-4 inline-block text-sm">
          Compare Will vs. Trust
        </Link>
      </section>

      <section>
        <h2 className="brand-heading mb-4 text-center text-lg font-semibold">Questions about pricing</h2>
        <div className="space-y-4">
          {FAQ.map((item) => (
            <div key={item.q} className="module-panel p-5">
              <h3 className="font-semibold">{item.q}</h3>
              <p className="text-muted mt-1 text-sm">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="text-muted text-center text-xs">
        This is a self-help tool, not a substitute for a lawyer. Prices shown are current as of
        today and apply per bundle, per household.
      </p>
    </main>
  );
}
