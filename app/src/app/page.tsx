import Link from "next/link";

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
        <h1 className="brand-heading text-4xl font-semibold sm:text-5xl">Wills, made clear.</h1>
        <p className="text-muted max-w-md text-base">
          A guided questionnaire that produces your Last Will and Testament plus the related
          documents most people need alongside it — free to complete, pay only when you&apos;re
          ready to download.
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
