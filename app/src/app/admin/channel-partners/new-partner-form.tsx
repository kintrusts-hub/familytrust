"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { createChannelPartner, type ActionState } from "./actions";

export function NewPartnerForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(createChannelPartner, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <p className="text-sm font-medium">Add a channel partner</p>
      <p className="text-xs text-gray-500">
        Standing in for self-serve signup on partner.kintrusts.com — records the business, doesn't
        create a login for them.
      </p>

      <label className="block text-sm">
        Business name
        <input name="business_name" required className="field-input mt-1 w-full" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          Contact name
          <input name="contact_name" className="field-input mt-1 w-full" />
        </label>
        <label className="block text-sm">
          Contact phone
          <input name="contact_phone" className="field-input mt-1 w-full" />
        </label>
        <label className="block text-sm">
          Primary state
          <input name="primary_state" placeholder="IL" className="field-input mt-1 w-full" />
        </label>
        <label className="block text-sm">
          Primary city
          <input name="primary_city" className="field-input mt-1 w-full" />
        </label>
      </div>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Adding…">Add partner</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Added.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
