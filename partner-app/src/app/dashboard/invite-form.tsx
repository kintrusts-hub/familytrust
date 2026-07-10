"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { inviteCustomer, type ActionState } from "./actions";

const BUNDLE_OPTIONS = [
  { value: "wills_bundle", label: "Wills" },
  { value: "trusts_bundle", label: "Trusts" },
];

export function InviteForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(inviteCustomer, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <p className="text-sm font-medium">Gift a credit to a customer</p>
      <p className="text-muted text-xs">
        Reserves one available credit for this email and sends them the gift email — nothing for them
        to redeem manually, it applies automatically the next time they unlock a plan on kintrusts.com.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          Bundle
          <select name="bundle_type" defaultValue="wills_bundle" className="field-input mt-1 w-full">
            {BUNDLE_OPTIONS.map((b) => (
              <option key={b.value} value={b.value}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          Customer email
          <input type="email" name="email" required className="field-input mt-1 w-full" />
        </label>
      </div>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Sending…">Send invite</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Invite sent.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
