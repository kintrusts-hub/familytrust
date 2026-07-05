import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-3xl font-semibold">Wills, made clear.</h1>
      <p className="max-w-md text-gray-500">
        A guided questionnaire that produces your Last Will and Testament plus the related
        documents most people need alongside it — free to complete, pay only when you&apos;re
        ready to download.
      </p>
      <p className="text-xs text-gray-400">
        This is a self-help tool, not a substitute for a lawyer.
      </p>
      <Link href="/sign-up" className="rounded bg-black px-5 py-2.5 text-white">
        Get started
      </Link>
      <Link href="/sign-in" className="text-sm text-gray-500 underline">
        Already have an account? Sign in
      </Link>
    </main>
  );
}
