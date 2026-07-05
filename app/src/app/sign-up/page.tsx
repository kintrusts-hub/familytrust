"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUpWithPassword, type AuthFormState } from "@/lib/auth-actions";

export default function SignUpPage() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    signUpWithPassword,
    undefined
  );

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-8">
      <h1 className="mb-2 text-xl font-semibold">Create your account</h1>
      <p className="mb-6 text-sm text-gray-500">
        You&apos;ll be set up as the primary account for your household — you can invite your
        spouse or other household members once you&apos;re in.
      </p>

      {state?.message ? (
        <p className="rounded bg-green-50 p-3 text-sm text-green-800">{state.message}</p>
      ) : (
        <form action={action} className="space-y-3">
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="w-full rounded border px-3 py-2"
          />
          <input
            type="password"
            name="password"
            required
            minLength={8}
            placeholder="Password (min. 8 characters)"
            className="w-full rounded border px-3 py-2"
          />
          <input
            type="password"
            name="confirm"
            required
            minLength={8}
            placeholder="Confirm password"
            className="w-full rounded border px-3 py-2"
          />
          {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
          <button
            disabled={pending}
            type="submit"
            className="w-full rounded bg-black px-3 py-2 text-white disabled:opacity-50"
          >
            {pending ? "Creating account…" : "Create account"}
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
