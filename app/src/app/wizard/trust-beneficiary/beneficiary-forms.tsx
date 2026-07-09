"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveResiduaryBeneficiary, addSpecificBequest, removeSpecificBequest } from "./actions";

export function ResiduaryForm({
  planId,
  defaultName,
  defaultAddress,
  defaultRelationship,
}: {
  planId: string;
  defaultName: string;
  defaultAddress: string;
  defaultRelationship: string;
}) {
  const [state, formAction] = useActionState(saveResiduaryBeneficiary, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <h2 className="brand-heading text-sm font-semibold">Residuary (remainder) beneficiary</h2>
      <label className="block text-sm">
        Full legal name
        <HelperText questionKey="residuary_beneficiary" />
        <input
          name="beneficiary_name"
          defaultValue={defaultName}
          required
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Address
        <input
          name="beneficiary_address"
          defaultValue={defaultAddress}
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Relationship to you (optional)
        <HelperText questionKey="relationship_label" />
        <input
          name="beneficiary_relationship"
          defaultValue={defaultRelationship}
          placeholder="e.g. spouse, daughter, friend"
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

export function AddBequestForm({ planId }: { planId: string }) {
  const [state, formAction] = useActionState(addSpecificBequest, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <h2 className="brand-heading text-sm font-semibold">Add a specific distribution</h2>
      <label className="block text-sm">
        Item or asset
        <HelperText questionKey="specific_bequest" />
        <input
          name="asset_description"
          placeholder="e.g. My lake house"
          required
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Beneficiary full legal name
        <input name="beneficiary_name" required className="field-input mt-1 w-full" />
      </label>
      <label className="block text-sm">
        Beneficiary address
        <input name="beneficiary_address" className="field-input mt-1 w-full" />
      </label>
      <label className="block text-sm">
        Beneficiary&apos;s relationship to you (optional)
        <HelperText questionKey="relationship_label" />
        <input
          name="beneficiary_relationship"
          placeholder="e.g. son, niece, friend"
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Share of this item, in percent (leave blank to give the whole item to this beneficiary)
        <input
          name="share_percentage"
          type="number"
          min={1}
          max={100}
          placeholder="e.g. 50"
          className="field-input mt-1 w-24"
        />
      </label>
      <p className="text-muted text-xs">
        To split one item between multiple people (e.g. a property 50/50 between two kids), add
        it once per beneficiary with the same item description and each person&apos;s share.
      </p>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Adding…">Add distribution</SubmitButton>
        {state?.success === true && <span className="text-sm text-green-700">Added.</span>}
        {state?.success === false && (
          <span className="text-sm text-red-700">Share must be a number between 1 and 100.</span>
        )}
      </div>
    </form>
  );
}

export function BequestList({
  planId,
  bequests,
}: {
  planId: string;
  bequests: {
    id: string;
    assetDescription: string;
    beneficiaryName: string;
    relationship: string | null;
    share: string | null;
  }[];
}) {
  if (!bequests.length) {
    return <p className="text-muted text-sm">No specific distributions added yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {bequests.map((b) => (
        <li key={b.id} className="module-panel flex items-center justify-between p-3 text-sm">
          <span>
            {b.assetDescription} → {b.beneficiaryName}
            {b.relationship && <span className="text-muted"> ({b.relationship})</span>}
            {b.share && <span className="text-muted"> — {b.share}</span>}
          </span>
          <form action={removeSpecificBequest}>
            <input type="hidden" name="plan_id" value={planId} />
            <input type="hidden" name="bequest_id" value={b.id} />
            <button type="submit" className="text-muted text-xs underline">
              Remove
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
