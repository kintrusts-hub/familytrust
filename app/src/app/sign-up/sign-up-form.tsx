"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signUpWithPassword, type AuthFormState } from "@/lib/auth-actions";
import { Turnstile, type TurnstileStatus } from "@/components/turnstile";

export function SignUpForm({ referralCode }: { referralCode?: string }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(
    signUpWithPassword,
    undefined
  );
  const [captchaStatus, setCaptchaStatus] = useState<TurnstileStatus>("pending");

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-8">
      <h1 className="brand-heading mb-2 text-xl font-semibold">Create your account</h1>
      <p className="text-muted mb-6 text-sm">
        You&apos;ll be set up as the primary account for your household — you can invite your
        spouse or other household members once you&apos;re in.
      </p>

      {state?.message ? (
        <p className="rounded bg-green-50 p-3 text-sm text-green-800">{state.message}</p>
      ) : (
        <form action={action} className="space-y-3">
          {referralCode && <input type="hidden" name="referral_code" value={referralCode} />}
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
            minLength={8}
            placeholder="Password (min. 8 characters)"
            className="field-input w-full"
          />
          <input
            type="password"
            name="confirm"
            required
            minLength={8}
            placeholder="Confirm password"
            className="field-input w-full"
          />
          <Turnstile onStatusChange={setCaptchaStatus} />
          {captchaStatus === "error" && (
            <p className="text-sm text-amber-700">Verification failed to load. Refresh the page and try again.</p>
          )}
          {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
          <button
            disabled={pending || captchaStatus !== "ready"}
            type="submit"
            className="btn-primary w-full"
          >
            {pending ? "Creating account…" : captchaStatus === "pending" ? "Verifying…" : "Create account"}
          </button>
        </form>
      )}

      <p className="text-muted mt-6 text-center text-sm">
        Already have an account?{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
