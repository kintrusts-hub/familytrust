"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signInWithPassword, type AuthFormState } from "@/lib/auth-actions";
import { Turnstile } from "@/components/turnstile";

export default function SignInPage() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    signInWithPassword,
    undefined
  );

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-8">
      <h1 className="brand-heading mb-2 text-xl font-semibold">Welcome back</h1>

      <form action={action} className="space-y-3">
        <input
          type="email"
          name="email"
          required
          placeholder="you@example.com"
          className="field-input w-full"
        />
        <input
          type="password"
          name="password"
          required
          placeholder="Password"
          className="field-input w-full"
        />
        <Turnstile />
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button disabled={pending} type="submit" className="btn-primary w-full">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <div className="text-muted mt-4 flex justify-between text-sm">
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
