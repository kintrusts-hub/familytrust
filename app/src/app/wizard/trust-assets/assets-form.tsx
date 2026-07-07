"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { addAsset, removeAsset } from "./actions";

export function AddAssetForm({ planId }: { planId: string }) {
  const [state, formAction] = useActionState(addAsset, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <h2 className="brand-heading text-sm font-semibold">Add an asset</h2>
      <label className="block text-sm">
        Asset description
        <HelperText questionKey="trust_asset_schedule" />
        <input
          name="asset_description"
          required
          placeholder="e.g. Primary residence at 123 Main St"
          className="field-input mt-1 w-full"
        />
      </label>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Adding…">Add asset</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Added.</span>}
      </div>
    </form>
  );
}

export function AssetsList({ planId, assets }: { planId: string; assets: string[] }) {
  if (!assets.length) {
    return <p className="text-muted text-sm">No assets added yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {assets.map((asset, index) => (
        <li
          key={`${asset}-${index}`}
          className="module-panel flex items-center justify-between p-3 text-sm"
        >
          <span>{asset}</span>
          <form action={removeAsset}>
            <input type="hidden" name="plan_id" value={planId} />
            <input type="hidden" name="asset_index" value={index} />
            <button type="submit" className="text-muted text-xs underline">
              Remove
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
