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
    documents: "Last Will, Durable POA, Healthcare POA, Advance Directive, HIPAA Authorization",
    single: WILLS_BUNDLE_PRICE_CENTS,
    couple: WILLS_BUNDLE_COUPLE_PRICE_CENTS,
    coupleNote: "for you and your spouse",
  },
  {
    name: "Trusts bundle",
    documents:
      "Living Trust, Pour-Over Will, Certificate of Trust, Bill of Transfer, Healthcare POA, Advance Directive, Durable POA, HIPAA Authorization",
    single: TRUSTS_BUNDLE_PRICE_CENTS,
    couple: TRUSTS_BUNDLE_COUPLE_PRICE_CENTS,
    coupleNote: "as a single joint trust for you and your spouse",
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

const PARTNER_AUDIENCE = [
  "Financial advisors & RIAs",
  "Banks & credit unions",
  "Employers & HR benefits",
  "Insurance agents",
  "Membership organizations",
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
        <h1 className="brand-heading text-4xl leading-tight font-semibold text-balance sm:text-5xl">
          What you build should <em style={{ color: "var(--color-accent)" }}>outlast</em> you.
        </h1>
        <p className="text-muted max-w-md text-base">
          A guided way to write your Will or set up a Living Trust — free to complete, and built
          to pass on clearly, not just legally.
        </p>
        <div className="flex items-center gap-4 pt-2">
          <Link href="/sign-up" className="btn-primary">
            Start for free
          </Link>
          <Link href="/sign-in" className="text-sm underline">
            Sign in
          </Link>
        </div>
      </section>

      <section id="pricing" className="mx-auto w-full max-w-3xl scroll-mt-6 px-8 pb-4">
        <h2 className="brand-heading mb-1 text-center text-lg font-semibold">Two ways to plan ahead</h2>
        <p className="text-muted mb-6 text-center text-sm">One flat price, paid once. No subscriptions.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {BUNDLES.map((bundle) => (
            <div key={bundle.name} className="module-panel p-6">
              <h3 className="brand-heading text-lg font-semibold">{bundle.name}</h3>
              <p className="text-muted mt-1 mb-5 min-h-11 text-xs">{bundle.documents}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
                  {formatPrice(bundle.single)}
                </span>
                <span className="text-muted text-sm">single</span>
              </div>
              <div
                className="text-muted mt-3 pt-3 text-sm"
                style={{ borderTop: "1px dashed var(--color-border)" }}
              >
                Or{" "}
                <strong style={{ color: "var(--color-foreground)", fontVariantNumeric: "tabular-nums" }}>
                  {formatPrice(bundle.couple)}
                </strong>{" "}
                {bundle.coupleNote}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-sm">
          <Link href="/pricing" className="underline">
            See full pricing details and what&apos;s included →
          </Link>
        </p>
      </section>

      <section className="grid w-full gap-4 px-8 pb-16 sm:grid-cols-3">
        {VALUE_PROPS.map((item) => (
          <div key={item.title} className="module-panel p-5">
            <h2 className="brand-heading mb-2 text-lg font-semibold">{item.title}</h2>
            <p className="text-muted text-sm">{item.body}</p>
          </div>
        ))}
      </section>

      {/* Last section before the shared Footer (layout.tsx) — a promo, not
          a core product surface, so it links out to the separate partner
          portal app rather than living as a route in this app (GO_TO_MARKET.md §9.1). */}
      <section className="mx-auto w-full max-w-3xl px-8 pb-16">
        <div className="module-panel flex flex-col items-center gap-4 p-8 text-center">
          <h2 className="brand-heading text-2xl font-semibold">Become a partner</h2>
          <p className="text-muted max-w-xl text-sm">
            Have customers, clients, members, or employees who need a Will or Trust? Get a referral
            link and earn a flat 30% commission every time someone signs up through it and pays —
            no purchase, no inventory.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {PARTNER_AUDIENCE.map((a) => (
              <span
                key={a}
                className="rounded-full px-3 py-1 text-xs"
                style={{ background: "var(--color-background)", color: "var(--color-foreground-muted)" }}
              >
                {a}
              </span>
            ))}
          </div>
          <a
            href="https://partner.kintrusts.com"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary mt-2"
          >
            Become a partner →
          </a>
        </div>
      </section>
    </main>
  );
}
