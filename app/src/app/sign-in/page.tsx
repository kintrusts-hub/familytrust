"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signInWithPassword, type AuthFormState } from "@/lib/auth-actions";
import { Turnstile, type TurnstileStatus } from "@/components/turnstile";

export default function SignInPage() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    signInWithPassword,
    undefined
  );
  const [captchaStatus, setCaptchaStatus] = useState<TurnstileStatus>("pending");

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
        <Turnstile onStatusChange={setCaptchaStatus} />
        {captchaStatus === "error" && (
          <p className="text-sm text-amber-700">
            Verification failed to load. Refresh the page and try again.
          </p>
        )}
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button
          disabled={pending || captchaStatus !== "ready"}
          type="submit"
          className="btn-primary w-full"
        >
          {pending ? "Signing in…" : captchaStatus === "pending" ? "Verifying…" : "Sign in"}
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
