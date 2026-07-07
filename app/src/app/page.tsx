import Link from "next/link";
import {
  WILLS_BUNDLE_PRICE_CENTS,
  WILLS_BUNDLE_COUPLE_PRICE_CENTS,
  TRUSTS_BUNDLE_PRICE_CENTS,
  TRUSTS_BUNDLE_COUPLE_PRICE_CENTS,
} from "@/lib/stripe";

const formatPrice = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "usd", minimumFractionDigits: 0 }).format(
    cents / 100
  );

const BUNDLES = [
  {
    name: "Wills bundle",
    documents: "Last Will, Durable Power of Attorney, Healthcare POA, Advance Directive, HIPAA Authorization",
    single: WILLS_BUNDLE_PRICE_CENTS,
    couple: WILLS_BUNDLE_COUPLE_PRICE_CENTS,
  },
  {
    name: "Trusts bundle",
    documents: "Revocable Living Trust, Pour-Over Will, Certificate of Trust",
    single: TRUSTS_BUNDLE_PRICE_CENTS,
    couple: TRUSTS_BUNDLE_COUPLE_PRICE_CENTS,
  },
];

const VALUE_PROPS = [
  {
    title: "Guided, not generic",
    body: "A questionnaire built around your family and your state's requirements — not a one-size-fits-all form.",
  },
  {
    title: "Free to complete",
    body: "Answer every question and see your draft before you ever pay. You're charged only when you're ready to finalize.",
  },
  {
    title: "Built for every state",
    body: "Estate planning, Wills & Trusts for all 50 states in USA, with the witness and execution rules your state actually requires.",
  },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ background: "var(--color-thread)" }}
          aria-hidden="true"
        />
        <h1 className="brand-heading text-4xl font-semibold sm:text-5xl">Wills &amp; Trusts, made clear.</h1>
        <p className="text-muted max-w-md text-base">
          A guided questionnaire that produces your Last Will and Testament or Revocable Living
          Trust, plus the related documents most people need alongside it — free to complete, pay
          only when you&apos;re ready to download.
        </p>
        <p className="text-muted text-xs">This is a self-help tool, not a substitute for a lawyer.</p>
        <div className="flex items-center gap-4 pt-2">
          <Link href="/sign-up" className="btn-primary">
            Get started
          </Link>
          <Link href="/sign-in" className="text-sm underline">
            Already have an account? Sign in
          </Link>
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-8 pb-4">
        <h2 className="brand-heading mb-1 text-center text-lg font-semibold">One flat price, paid once</h2>
        <p className="text-muted mb-6 text-center text-sm">No subscriptions, no auto-renewals.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {BUNDLES.map((bundle) => (
            <div key={bundle.name} className="module-panel p-5">
              <h3 className="brand-heading text-base font-semibold">{bundle.name}</h3>
              <p className="text-muted mt-1 mb-4 text-xs">{bundle.documents}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold">{formatPrice(bundle.single)}</span>
                <span className="text-muted text-xs">single</span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-lg font-semibold">{formatPrice(bundle.couple)}</span>
                <span className="text-muted text-xs">for you and your spouse</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid w-full gap-4 px-8 pb-16 sm:grid-cols-3">
        {VALUE_PROPS.map((item) => (
          <div key={item.title} className="module-panel p-5">
            <h2 className="brand-heading mb-2 text-lg font-semibold">{item.title}</h2>
            <p className="text-muted text-sm">{item.body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
