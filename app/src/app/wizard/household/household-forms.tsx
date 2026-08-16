"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveHousehold, generateDraft, saveMaritalStatus, addChild, removeChild } from "./actions";

export function HouseholdForm({
  planId,
  defaultFullName,
  defaultAddress,
  defaultStateOfExecution,
  availableStates,
}: {
  planId: string;
  defaultFullName: string;
  defaultAddress: string;
  defaultStateOfExecution: string;
  availableStates: { code: string; name: string }[];
}) {
  const [state, formAction] = useActionState(saveHousehold, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <label className="block text-sm">
        Full legal name
        <HelperText questionKey="testator_full_name" />
        <input
          name="full_name"
          defaultValue={defaultFullName}
          required
          className="field-input mt-1 w-full"
        />
      </label>

      <label className="block text-sm">
        Address
        <HelperText questionKey="testator_address" />
        <input
          name="address"
          defaultValue={defaultAddress}
          required
          className="field-input mt-1 w-full"
        />
      </label>

      <label className="block text-sm">
        State of execution
        <HelperText questionKey="state_of_execution" />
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
            The Wills bundle isn&apos;t available in any state yet.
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

export function FamilyForm({
  planId,
  defaultMaritalStatus,
  defaultSpouseName,
}: {
  planId: string;
  defaultMaritalStatus: string;
  defaultSpouseName: string;
}) {
  const [state, formAction] = useActionState(saveMaritalStatus, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <h2 className="brand-heading text-sm font-semibold">Marital status</h2>
      <label className="block text-sm">
        Current marital status
        <HelperText questionKey="marital_status" />
        <select
          name="marital_status"
          defaultValue={defaultMaritalStatus}
          required
          className="field-input mt-1 w-full"
        >
          <option value="" disabled>
            Select one
          </option>
          <option value="single">Single (never married)</option>
          <option value="married">Married</option>
          <option value="divorced">Divorced</option>
          <option value="widowed">Widowed</option>
        </select>
      </label>
      <label className="block text-sm">
        Spouse&apos;s full name (if married)
        <input
          name="spouse_name"
          defaultValue={defaultSpouseName}
          className="field-input mt-1 w-full"
        />
      </label>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…">Save</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Saved.</span>}
      </div>
    </form>
  );
}

export function AddChildForm({ planId }: { planId: string }) {
  const [state, formAction] = useActionState(addChild, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <h2 className="brand-heading text-sm font-semibold">Add a child</h2>
      <label className="block text-sm">
        Full name
        <HelperText questionKey="children_list" />
        <input name="child_name" required className="field-input mt-1 w-full" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_minor" className="h-4 w-4" />
        This child is currently a minor
      </label>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Adding…">Add child</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Added.</span>}
      </div>
    </form>
  );
}

export function ChildrenList({
  planId,
  kids,
}: {
  planId: string;
  kids: { name: string; isMinor: boolean }[];
}) {
  if (!kids.length) {
    return <p className="text-muted text-sm">No children added yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {kids.map((child, index) => (
        <li
          key={`${child.name}-${index}`}
          className="module-panel flex items-center justify-between p-3 text-sm"
        >
          <span>
            {child.name}
            {child.isMinor && <span className="text-muted"> (minor)</span>}
          </span>
          <form action={removeChild}>
            <input type="hidden" name="plan_id" value={planId} />
            <input type="hidden" name="child_index" value={index} />
            <button type="submit" className="text-muted text-xs underline">
              Remove
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}

export function GenerateDraftForm({
  planId,
  status,
  downloadUrl,
  documentCode,
}: {
  planId: string;
  status: string;
  downloadUrl: string | null;
  documentCode?: string;
}) {
  const [state, formAction] = useActionState(generateDraft, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <p className="text-sm">
        Document status: <span className="uppercase">{status}</span>
      </p>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Generating…">Generate draft Last Will (PDF)</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Generated.</span>}
      </div>
      {downloadUrl && (
        <p className="text-sm">
          Latest version <span className="font-mono text-xs">{documentCode}</span> —{" "}
          <a href={downloadUrl} className="underline">
            download
          </a>
        </p>
      )}
    </form>
  );
}
