"use client";

import { useActionState } from "react";
import { requestPasswordReset, type ResetRequestState } from "./actions";

export default function ResetPasswordPage() {
  const [state, action, pending] = useActionState<ResetRequestState, FormData>(
    requestPasswordReset,
    undefined
  );

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-8">
      <h1 className="mb-2 text-xl font-semibold">Reset your password</h1>
      <p className="mb-6 text-sm text-gray-500">
        We&apos;ll email you a link to set a new password.
      </p>

      {state?.sent ? (
        <p className="rounded bg-green-50 p-3 text-sm text-green-800">
          Check your email for a link to reset your password.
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
            {pending ? "Sending…" : "Email me a reset link"}
          </button>
        </form>
      )}
    </main>
  );
}
