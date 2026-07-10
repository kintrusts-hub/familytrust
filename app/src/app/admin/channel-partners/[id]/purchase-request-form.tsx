"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { createPurchaseRequest, type ActionState } from "../actions";

const BUNDLE_OPTIONS = [
  { value: "wills_bundle", label: "Wills" },
  { value: "trusts_bundle", label: "Trusts" },
];

export function PurchaseRequestForm({ partnerId }: { partnerId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(createPurchaseRequest, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="partner_id" value={partnerId} />
      <p className="text-sm font-medium">Record a purchase request</p>
      <p className="text-xs text-gray-500">
        Priced at the partner&apos;s current tier discount. Creates an &quot;awaiting payment&quot; row
        with a reference code — confirm it below once the Zelle/ACH transfer lands.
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
        <SubmitButton pendingText="Recording…">Create purchase request</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Created.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
