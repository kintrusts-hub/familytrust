"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveTrustees } from "./actions";

export function TrusteeForm({
  planId,
  defaultInitialName,
  defaultInitialAddress,
  defaultSuccessorPrimaryName,
  defaultSuccessorPrimaryAddress,
  defaultSuccessorPrimaryRelationship,
  defaultSuccessorAlternateName,
  defaultSuccessorAlternateAddress,
  defaultSuccessorAlternateRelationship,
}: {
  planId: string;
  defaultInitialName: string;
  defaultInitialAddress: string;
  defaultSuccessorPrimaryName: string;
  defaultSuccessorPrimaryAddress: string;
  defaultSuccessorPrimaryRelationship: string;
  defaultSuccessorAlternateName: string;
  defaultSuccessorAlternateAddress: string;
  defaultSuccessorAlternateRelationship: string;
}) {
  const [state, formAction] = useActionState(saveTrustees, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />

      <h2 className="brand-heading text-sm font-semibold">Initial trustee</h2>
      <label className="block text-sm">
        Full legal name
        <HelperText questionKey="trustee_initial" />
        <input
          name="initial_name"
          defaultValue={defaultInitialName}
          required
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Address
        <input
          name="initial_address"
          defaultValue={defaultInitialAddress}
          className="field-input mt-1 w-full"
        />
      </label>

      <h2 className="brand-heading mt-4 text-sm font-semibold">Primary successor trustee</h2>
      <label className="block text-sm">
        Full legal name
        <HelperText questionKey="trustee_successor" />
        <input
          name="successor_primary_name"
          defaultValue={defaultSuccessorPrimaryName}
          required
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Address
        <input
          name="successor_primary_address"
          defaultValue={defaultSuccessorPrimaryAddress}
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Relationship to you (optional)
        <HelperText questionKey="relationship_label" />
        <input
          name="successor_primary_relationship"
          defaultValue={defaultSuccessorPrimaryRelationship}
          placeholder="e.g. spouse, adult child, friend"
          className="field-input mt-1 w-full"
        />
      </label>

      <h2 className="brand-heading mt-4 text-sm font-semibold">Alternate successor trustee (optional)</h2>
      <label className="block text-sm">
        Full legal name
        <input
          name="successor_alternate_name"
          defaultValue={defaultSuccessorAlternateName}
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Address
        <input
          name="successor_alternate_address"
          defaultValue={defaultSuccessorAlternateAddress}
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Relationship to you (optional)
        <input
          name="successor_alternate_relationship"
          defaultValue={defaultSuccessorAlternateRelationship}
          placeholder="e.g. spouse, adult child, friend"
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
