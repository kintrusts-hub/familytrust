"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveExecutor } from "./actions";

export function ExecutorForm({
  planId,
  defaultPrimaryName,
  defaultPrimaryAddress,
  defaultPrimaryRelationship,
  defaultAlternateName,
  defaultAlternateAddress,
  defaultAlternateRelationship,
}: {
  planId: string;
  defaultPrimaryName: string;
  defaultPrimaryAddress: string;
  defaultPrimaryRelationship: string;
  defaultAlternateName: string;
  defaultAlternateAddress: string;
  defaultAlternateRelationship: string;
}) {
  const [state, formAction] = useActionState(saveExecutor, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />

      <h2 className="brand-heading text-sm font-semibold">Primary executor</h2>
      <label className="block text-sm">
        Full legal name
        <HelperText questionKey="executor_selection" />
        <input
          name="primary_name"
          defaultValue={defaultPrimaryName}
          required
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Address
        <HelperText questionKey="executor_address" />
        <input
          name="primary_address"
          defaultValue={defaultPrimaryAddress}
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Relationship to you (optional)
        <HelperText questionKey="relationship_label" />
        <input
          name="primary_relationship"
          defaultValue={defaultPrimaryRelationship}
          placeholder="e.g. spouse, daughter, friend"
          className="field-input mt-1 w-full"
        />
      </label>

      <h2 className="brand-heading mt-4 text-sm font-semibold">Alternate executor (optional)</h2>
      <label className="block text-sm">
        Full legal name
        <HelperText questionKey="executor_alternate" />
        <input
          name="alternate_name"
          defaultValue={defaultAlternateName}
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Address
        <input
          name="alternate_address"
          defaultValue={defaultAlternateAddress}
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Relationship to you (optional)
        <input
          name="alternate_relationship"
          defaultValue={defaultAlternateRelationship}
          placeholder="e.g. spouse, son, friend"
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
