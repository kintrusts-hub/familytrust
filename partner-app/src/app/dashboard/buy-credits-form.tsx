"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { requestPurchase, type ActionState } from "./actions";

const BUNDLE_OPTIONS = [
  { value: "wills_bundle", label: "Wills" },
  { value: "trusts_bundle", label: "Trusts" },
];

export function BuyCreditsForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(requestPurchase, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <p className="text-sm font-medium">Buy credits</p>
      <p className="text-muted text-xs">
        Priced at your current tier discount. Submitting adds a row to Purchase history below with a
        reference code — send payment using the instructions on this page with that code in the memo;
        credits appear once we confirm the transfer.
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
          Quantity
          <input type="number" name="quantity" min={1} defaultValue={1} required className="field-input mt-1 w-full" />
        </label>
      </div>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Submitting…">Request purchase</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Requested — see Purchase history below.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
