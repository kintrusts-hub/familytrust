"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { US_STATES } from "@/lib/usStates";
import { saveGrantor } from "./actions";

export function GrantorForm({
  planId,
  defaultFullName,
  defaultAddress,
  defaultTrustName,
  defaultStateOfExecution,
}: {
  planId: string;
  defaultFullName: string;
  defaultAddress: string;
  defaultTrustName: string;
  defaultStateOfExecution: string;
}) {
  const [state, formAction] = useActionState(saveGrantor, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <label className="block text-sm">
        Your full legal name (the grantor)
        <HelperText questionKey="grantor_selection" />
        <input
          name="full_name"
          defaultValue={defaultFullName}
          required
          className="field-input mt-1 w-full"
        />
      </label>

      <label className="block text-sm">
        Address
        <input
          name="address"
          defaultValue={defaultAddress}
          required
          className="field-input mt-1 w-full"
        />
      </label>

      <label className="block text-sm">
        Trust name
        <HelperText questionKey="trust_name" />
        <input
          name="trust_name"
          defaultValue={defaultTrustName}
          required
          placeholder="e.g. The Smith Family Trust"
          className="field-input mt-1 w-full"
        />
      </label>

      <label className="block text-sm">
        State of execution
        <select
          key={defaultStateOfExecution}
          name="state_of_execution"
          defaultValue={defaultStateOfExecution}
          required
          className="field-input mt-1 w-full"
        >
          {US_STATES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </select>
      </label>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…">Save</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Saved.</span>}
      </div>
    </form>
  );
}
