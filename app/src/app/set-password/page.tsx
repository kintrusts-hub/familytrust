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
      <h1 className="mb-2 text-xl font-semibold">Set your password</h1>
      <p className="mb-6 text-sm text-gray-500">
        Choose a password to sign in with going forward.
      </p>

      <form action={action} className="space-y-3">
        <input
          type="password"
          name="password"
          required
          minLength={8}
          placeholder="New password"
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
          {pending ? "Saving…" : "Save password"}
        </button>
      </form>
    </main>
  );
}
