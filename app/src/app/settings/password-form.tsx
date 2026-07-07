"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { changePassword } from "./actions";

export function PasswordForm() {
  const [state, formAction] = useActionState(changePassword, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <h2 className="brand-heading text-sm font-semibold">Change password</h2>
      <label className="block text-sm">
        Current password
        <input
          type="password"
          name="current_password"
          required
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        New password
        <input
          type="password"
          name="new_password"
          required
          minLength={8}
          placeholder="Min. 8 characters"
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Confirm new password
        <input
          type="password"
          name="confirm_password"
          required
          minLength={8}
          className="field-input mt-1 w-full"
        />
      </label>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…">Save</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Password updated.</span>}
      </div>
    </form>
  );
}
