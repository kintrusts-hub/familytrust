"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { signUpWithPassword, type AuthFormState } from "@/lib/auth-actions";
import { Turnstile, type TurnstileStatus } from "@/components/turnstile";

export function SignUpForm() {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(signUpWithPassword, undefined);
  const [captchaStatus, setCaptchaStatus] = useState<TurnstileStatus>("pending");

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-8">
      <h1 className="brand-heading mb-2 text-xl font-semibold">Become a KinTrusts channel partner</h1>
      <p className="text-muted mb-6 text-sm">
        Buy Wills/Trusts bundles in bulk at a tier discount, then gift or resell them to your own
        customers. New accounts are reviewed before activation — usually within a business day.
      </p>

      {state?.message ? (
        <p className="rounded bg-green-50 p-3 text-sm text-green-800">{state.message}</p>
      ) : (
        <form action={action} className="space-y-3">
          <input
            type="text"
            name="business_name"
            required
            placeholder="Business name"
            className="field-input w-full"
          />
          <input type="email" name="email" required placeholder="you@example.com" className="field-input w-full" />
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
            {pending ? "Creating account…" : captchaStatus === "pending" ? "Verifying…" : "Create partner account"}
          </button>
        </form>
      )}

      <p className="text-muted mt-6 text-center text-sm">
        Already a partner?{" "}
        <Link href="/sign-in" className="underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
