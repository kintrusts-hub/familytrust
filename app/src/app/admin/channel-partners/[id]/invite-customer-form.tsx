"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { inviteCustomer, type ActionState } from "../actions";

const BUNDLE_OPTIONS = [
  { value: "wills_bundle", label: "Wills" },
  { value: "trusts_bundle", label: "Trusts" },
];

export function InviteCustomerForm({ partnerId }: { partnerId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(inviteCustomer, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="partner_id" value={partnerId} />
      <p className="text-sm font-medium">Invite a customer</p>
      <p className="text-xs text-gray-500">
        Reserves the oldest available credit of the chosen bundle type for this email and sends the
        gift email. That credit auto-applies the next time this person unlocks a plan of that bundle
        type on kintrusts.com — no code to enter.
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
