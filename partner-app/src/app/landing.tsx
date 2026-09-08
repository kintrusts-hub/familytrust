import Link from "next/link";

const STEPS = [
  {
    title: "Sign up instantly",
    body: "Fill in your business details and get your referral link right away — nothing to buy, nothing to wait on.",
  },
  {
    title: "Share your link",
    body: "Hand it to clients, members, or employees however you already reach them — email, a resource page, a benefits packet.",
  },
  {
    title: "Earn 30% automatically",
    body: "When someone signs up through your link and pays, you earn a flat 30% commission — no inventory, no invoicing, no approval wait.",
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
          Share your referral link with clients, members, or employees and earn a flat 30%
          commission every time someone signs up through it and pays — no purchase, no inventory.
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
        <h2 className="brand-heading mb-1 text-center text-lg font-semibold">One flat rate</h2>
        <p className="text-muted mb-6 text-center text-sm">
          No tiers, no volume requirements — every partner earns the same commission from day one.
        </p>
        <div className="module-panel mx-auto max-w-xs p-6 text-center">
          <p className="text-5xl font-bold" style={{ fontVariantNumeric: "tabular-nums" }}>
            30%
          </p>
          <p className="text-muted mt-1 text-sm">of every referred sale, paid automatically</p>
        </div>
        <p className="text-muted mt-4 text-center text-xs">
          Already recruiting other partners? Ask KinTrusts about becoming a Team Lead or Program
          Lead, which earns an override on top of your own referrals.
        </p>
      </section>
    </main>
  );
}
