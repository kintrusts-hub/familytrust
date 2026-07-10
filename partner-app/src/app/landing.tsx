import Link from "next/link";
import { TIER_DISCOUNT_PERCENT, BUNDLE_PRICE_CENTS, discountedUnitPriceCents, type PartnerTier } from "@/lib/channelPartners";

const formatPrice = (cents: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "usd", minimumFractionDigits: 0 }).format(
    cents / 100
  );

const TIERS: { tier: PartnerTier; range: string }[] = [
  { tier: "bronze", range: "1–25 units/year" },
  { tier: "silver", range: "26–50 units/year" },
  { tier: "gold", range: "51–100 units/year" },
  { tier: "platinum", range: "101+ units/year" },
];

const STEPS = [
  {
    title: "Sign up instantly",
    body: "No approval wait — fill in your business details and you're in. Buying credits still requires a confirmed payment, but nothing about signing up is gated.",
  },
  {
    title: "Buy credits at your tier discount",
    body: "Pick a bundle and quantity, then pay by Zelle or ACH with the reference code we give you. Credits appear once we confirm the transfer landed.",
  },
  {
    title: "Gift or resell to your customers",
    body: "Send an email invite from your dashboard. Your customer's documents unlock automatically the moment they complete their questionnaire on kintrusts.com — no code to redeem.",
  },
];

const AUDIENCE = [
  "Financial advisors & RIAs",
  "Banks & credit unions",
  "Employers & HR benefits",
  "Insurance agents",
  "Membership organizations",
];

export function Landing() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="mx-auto flex max-w-3xl flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
        <h1 className="brand-heading text-4xl leading-tight font-semibold text-balance sm:text-5xl">
          Grow your business with <em style={{ color: "var(--color-accent)" }}>estate planning</em>.
        </h1>
        <p className="text-muted max-w-md text-base">
          Buy KinTrusts Wills &amp; Trusts bundles in bulk at a tier discount, then gift or resell
          them to your own clients, members, or employees.
        </p>
        <div className="flex items-center gap-4 pt-2">
          <Link href="/sign-up" className="btn-primary">
            Become a partner
          </Link>
          <Link href="/sign-in" className="text-sm underline">
            Sign in
          </Link>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {AUDIENCE.map((a) => (
            <span
              key={a}
              className="rounded-full px-3 py-1 text-xs"
              style={{ background: "var(--color-background)", color: "var(--color-foreground-muted)" }}
            >
              {a}
            </span>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-3xl px-8 pb-4">
        <h2 className="brand-heading mb-1 text-center text-lg font-semibold">How it works</h2>
        <p className="text-muted mb-6 text-center text-sm">
          Three steps from signup to your first satisfied customer.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="module-panel p-5">
              <p className="text-muted mb-2 text-xs font-semibold tracking-wide uppercase">Step {i + 1}</p>
              <h3 className="brand-heading mb-2 text-base font-semibold">{step.title}</h3>
              <p className="text-muted text-sm">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto w-full max-w-3xl scroll-mt-6 px-8 pb-16">
        <h2 className="brand-heading mb-1 text-center text-lg font-semibold">Tier discounts</h2>
        <p className="text-muted mb-6 text-center text-sm">
          Set annually from your prior year's volume — mid-year upgrades apply immediately and
          never fall back until the next January 1st.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map(({ tier, range }) => (
            <div key={tier} className="module-panel p-5 text-center">
              <h3 className="brand-heading text-lg font-semibold capitalize">{tier}</h3>
              <p className="text-muted mt-1 text-xs">{range}</p>
              <p className="mt-3 text-3xl font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
                {TIER_DISCOUNT_PERCENT[tier]}%
              </p>
              <p className="text-muted text-xs">off retail</p>
              <div className="text-muted mt-3 pt-3 text-xs" style={{ borderTop: "1px dashed var(--color-border)" }}>
                Wills from{" "}
                <strong style={{ color: "var(--color-foreground)" }}>
                  {formatPrice(discountedUnitPriceCents("wills_bundle", tier))}
                </strong>
                <br />
                Trusts from{" "}
                <strong style={{ color: "var(--color-foreground)" }}>
                  {formatPrice(discountedUnitPriceCents("trusts_bundle", tier))}
                </strong>
              </div>
            </div>
          ))}
        </div>
        <p className="text-muted mt-4 text-center text-xs">
          Retail: {formatPrice(BUNDLE_PRICE_CENTS.wills_bundle)} Wills · {formatPrice(BUNDLE_PRICE_CENTS.trusts_bundle)} Trusts.
          What you charge your own customers is entirely up to you.
        </p>
      </section>
    </main>
  );
}
