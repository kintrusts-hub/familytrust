"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signInWithPassword, type AuthFormState } from "@/lib/auth-actions";

export default function SignInPage() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    signInWithPassword,
    undefined
  );

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-8">
      <h1 className="mb-2 text-xl font-semibold">Welcome back</h1>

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
          placeholder="Password"
          className="w-full rounded border px-3 py-2"
        />
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button
          disabled={pending}
          type="submit"
          className="w-full rounded bg-black px-3 py-2 text-white disabled:opacity-50"
        >
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="mt-4 flex justify-between text-sm text-gray-500">
        <Link href="/reset-password" className="underline">
          Forgot password?
        </Link>
        <Link href="/sign-up" className="underline">
          Create an account
        </Link>
      </div>
    </main>
  );
}
