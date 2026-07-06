"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveHousehold, generateDraft } from "./actions";

export function HouseholdForm({
  planId,
  defaultFullName,
  defaultAddress,
}: {
  planId: string;
  defaultFullName: string;
  defaultAddress: string;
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

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…">Save</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Saved.</span>}
      </div>
    </form>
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
