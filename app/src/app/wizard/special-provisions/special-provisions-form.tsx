"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveSpecialProvisions } from "./actions";

export function SpecialProvisionsForm({
  planId,
  defaultPetCaretakerName,
  defaultPetCareInstructions,
  defaultIncludeNoContest,
  defaultIncludeDigitalAssets,
  defaultDisinheritedNames,
}: {
  planId: string;
  defaultPetCaretakerName: string;
  defaultPetCareInstructions: string;
  defaultIncludeNoContest: boolean;
  defaultIncludeDigitalAssets: boolean;
  defaultDisinheritedNames: string;
}) {
  const [state, formAction] = useActionState(saveSpecialProvisions, null);

  return (
    <form action={formAction} className="module-panel space-y-5 p-4">
      <input type="hidden" name="plan_id" value={planId} />

      <div className="space-y-3">
        <h2 className="brand-heading text-sm font-semibold">Care of pets</h2>
        <label className="block text-sm">
          Pet caretaker&apos;s full name (optional)
          <HelperText questionKey="pet_care" />
          <input
            name="pet_caretaker_name"
            defaultValue={defaultPetCaretakerName}
            className="field-input mt-1 w-full"
          />
        </label>
        <label className="block text-sm">
          Care instructions (optional)
          <textarea
            name="pet_care_instructions"
            defaultValue={defaultPetCareInstructions}
            rows={2}
            className="field-input mt-1 w-full"
          />
        </label>
      </div>

      <div className="space-y-3">
        <h2 className="brand-heading text-sm font-semibold">Disinheritance</h2>
        <label className="block text-sm">
          Anyone you want to explicitly state is not a beneficiary (optional)
          <HelperText questionKey="disinheritance" />
          <input
            name="disinherited_names"
            defaultValue={defaultDisinheritedNames}
            placeholder="e.g. John Smith"
            className="field-input mt-1 w-full"
          />
        </label>
      </div>

      <div className="space-y-3">
        <h2 className="brand-heading text-sm font-semibold">Other provisions</h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="include_no_contest"
            defaultChecked={defaultIncludeNoContest}
            className="h-4 w-4"
          />
          Include a no-contest clause
          <HelperText questionKey="no_contest_clause" />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="include_digital_assets"
            defaultChecked={defaultIncludeDigitalAssets}
            className="h-4 w-4"
          />
          Authorize my executor to access my digital assets
          <HelperText questionKey="digital_assets_clause" />
        </label>
      </div>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…">Save</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Saved.</span>}
      </div>
    </form>
  );
}
