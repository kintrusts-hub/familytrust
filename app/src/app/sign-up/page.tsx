"use client";

import { useActionState } from "react";
import Link from "next/link";
import { sendMagicLink, type MagicLinkState } from "@/lib/auth-actions";

// Same underlying mechanism as /sign-in (src/lib/auth-actions.ts) — Supabase
// creates the account automatically the first time the emailed link is
// verified. This page exists for the UX framing ("I'm new here"), not a
// different auth flow.
export default function SignUpPage() {
  const [state, action, pending] = useActionState<MagicLinkState, FormData>(
    sendMagicLink,
    undefined
  );

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-8">
      <h1 className="mb-2 text-xl font-semibold">Create your account</h1>
      <p className="mb-6 text-sm text-gray-500">
        No password to set — we&apos;ll email you a link that creates your account and signs you
        in.
      </p>

      {state?.sent ? (
        <p className="rounded bg-green-50 p-3 text-sm text-green-800">
          Check your email for a link to finish creating your account.
        </p>
      ) : (
        <form action={action} className="space-y-3">
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="w-full rounded border px-3 py-2"
          />
          {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
          <button
            disabled={pending}
            type="submit"
            className="w-full rounded bg-black px-3 py-2 text-white disabled:opacity-50"
          >
            {pending ? "Sending…" : "Email me a sign-up link"}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
