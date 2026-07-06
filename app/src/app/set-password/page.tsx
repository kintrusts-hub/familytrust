"use client";

import { useActionState } from "react";
import { setPassword, type SetPasswordState } from "./actions";

export default function SetPasswordPage() {
  const [state, action, pending] = useActionState<SetPasswordState, FormData>(
    setPassword,
    undefined
  );

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center p-8">
      <h1 className="brand-heading mb-2 text-xl font-semibold">Set your password</h1>
      <p className="text-muted mb-6 text-sm">
        Choose a password to sign in with going forward.
      </p>

      <form action={action} className="space-y-3">
        <input
          type="password"
          name="password"
          required
          minLength={8}
          placeholder="New password"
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
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button disabled={pending} type="submit" className="btn-primary w-full">
          {pending ? "Saving…" : "Save password"}
        </button>
      </form>
    </main>
  );
}
