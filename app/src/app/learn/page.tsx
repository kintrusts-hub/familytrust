import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Learn — Wills & Trusts Explained | KinTrusts",
  description:
    "Plain-language explanations of wills, living trusts, and the documents that go with each — no jargon, no upsell.",
};

const ARTICLES = [
  {
    href: "/learn/what-is-a-will",
    title: "What Is a Will?",
    teaser: "What a will actually does, what happens if you die without one, and what's in a Wills bundle.",
  },
  {
    href: "/learn/what-is-a-trust",
    title: "What Is a Living Trust?",
    teaser: "Why people set up a trust, what's in a Trusts bundle, and the one step that makes or breaks it.",
  },
  {
    href: "/learn/wills-vs-trusts",
    title: "Will vs. Trust: Which Do You Need?",
    teaser: "The real differences, when each one makes sense, and why many people end up with both.",
  },
];

export default function LearnPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 p-8">
      <div>
        <h1 className="brand-heading text-3xl font-semibold">Learn</h1>
        <p className="text-muted mt-2 max-w-xl text-base">
          Estate planning explained in plain language. If you&apos;re not sure whether you need a will,
          a trust, or both, start here.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-1">
        {ARTICLES.map((article) => (
          <Link key={article.href} href={article.href} className="module-panel block p-5 hover:opacity-90">
            <h2 className="brand-heading text-lg font-semibold">{article.title}</h2>
            <p className="text-muted mt-1 text-sm">{article.teaser}</p>
            <span className="mt-3 inline-block text-sm underline">Read →</span>
          </Link>
        ))}
      </div>

      <div className="module-panel flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="brand-heading font-semibold">Ready to start?</h2>
          <p className="text-muted text-sm">Free to complete — pay only when you&apos;re ready to download.</p>
        </div>
        <Link href="/sign-up" className="btn-primary text-sm whitespace-nowrap">
          Get started
        </Link>
      </div>
    </main>
  );
}
