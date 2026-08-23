"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveGrantor } from "./actions";

export function GrantorForm({
  planId,
  isJoint,
  defaultFullName,
  defaultAddress,
  defaultTrustName,
  defaultCoFullName,
  defaultCoAddress,
  defaultStateOfExecution,
  availableStates,
}: {
  planId: string;
  isJoint: boolean;
  defaultFullName: string;
  defaultAddress: string;
  defaultTrustName: string;
  defaultCoFullName: string;
  defaultCoAddress: string;
  defaultStateOfExecution: string;
  availableStates: { code: string; name: string }[];
}) {
  const [state, formAction] = useActionState(saveGrantor, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <label className="block text-sm">
        {isJoint ? "First grantor's full legal name" : "Your full legal name (the grantor)"}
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

      {isJoint && (
        <>
          <label className="block text-sm">
            Second grantor&apos;s full legal name
            <input
              name="co_full_name"
              defaultValue={defaultCoFullName}
              required
              className="field-input mt-1 w-full"
            />
          </label>

          <label className="block text-sm">
            Second grantor&apos;s address
            <input
              name="co_address"
              defaultValue={defaultCoAddress}
              required
              className="field-input mt-1 w-full"
            />
          </label>
        </>
      )}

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
        {availableStates.length > 0 ? (
          <select
            key={defaultStateOfExecution}
            name="state_of_execution"
            defaultValue={defaultStateOfExecution}
            required
            className="field-input mt-1 w-full"
          >
            {availableStates.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        ) : (
          <p className="text-muted mt-1 text-sm">
            The Trusts bundle isn&apos;t available in any state yet.
          </p>
        )}
      </label>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…" disabled={availableStates.length === 0}>
          Save
        </SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Saved.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
