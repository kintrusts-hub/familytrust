"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { savePreferences, generateAdvanceDirectiveDraft } from "./actions";

export function PreferencesForm({
  planId,
  defaultLifeSustaining,
  defaultArtificialNutrition,
  defaultOrganDonation,
}: {
  planId: string;
  defaultLifeSustaining: string;
  defaultArtificialNutrition: string;
  defaultOrganDonation: string;
}) {
  const [state, formAction] = useActionState(savePreferences, null);

  return (
    <form action={formAction} className="module-panel space-y-5 p-4">
      <input type="hidden" name="plan_id" value={planId} />

      <div>
        <h2 className="brand-heading mb-2 text-sm font-semibold">Life-sustaining treatment</h2>
        <p className="text-muted mb-2 text-xs">
          If you had a terminal condition or were permanently unconscious, what would you want?
          <HelperText questionKey="life_sustaining_treatment" />
        </p>
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="life_sustaining"
              value="withhold"
              defaultChecked={defaultLifeSustaining === "withhold"}
              className="h-4 w-4"
            />
            Withhold or withdraw life-sustaining treatment, allowing a natural death
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="life_sustaining"
              value="provide"
              defaultChecked={defaultLifeSustaining === "provide"}
              className="h-4 w-4"
            />
            Provide life-sustaining treatment for as long as possible
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="life_sustaining"
              value="agent_decides"
              defaultChecked={defaultLifeSustaining === "agent_decides"}
              className="h-4 w-4"
            />
            Leave this decision to my health care agent
          </label>
        </div>
      </div>

      <div>
        <h2 className="brand-heading mb-2 text-sm font-semibold">Artificial nutrition and hydration</h2>
        <p className="text-muted mb-2 text-xs">
          Some people want a feeding tube or IV fluids continued even if other treatment is
          withheld.
          <HelperText questionKey="artificial_nutrition" />
        </p>
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="artificial_nutrition"
              value="withhold"
              defaultChecked={defaultArtificialNutrition === "withhold"}
              className="h-4 w-4"
            />
            Withhold or withdraw, under the same circumstances as above
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="artificial_nutrition"
              value="provide"
              defaultChecked={defaultArtificialNutrition === "provide"}
              className="h-4 w-4"
            />
            Provide, even if other life-sustaining treatment is withheld
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="artificial_nutrition"
              value="agent_decides"
              defaultChecked={defaultArtificialNutrition === "agent_decides"}
              className="h-4 w-4"
            />
            Leave this decision to my health care agent
          </label>
        </div>
      </div>

      <div>
        <h2 className="brand-heading mb-2 text-sm font-semibold">Organ and tissue donation</h2>
        <p className="text-muted mb-2 text-xs">
          <HelperText questionKey="organ_donation" />
        </p>
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="organ_donation"
              value="yes"
              defaultChecked={defaultOrganDonation === "yes"}
              className="h-4 w-4"
            />
            Yes, I wish to donate
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="organ_donation"
              value="no"
              defaultChecked={defaultOrganDonation === "no"}
              className="h-4 w-4"
            />
            No, I do not wish to donate
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="organ_donation"
              value="agent_decides"
              defaultChecked={defaultOrganDonation === "agent_decides"}
              className="h-4 w-4"
            />
            Leave this decision to my health care agent or next of kin
          </label>
        </div>
      </div>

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
  const [state, formAction] = useActionState(generateAdvanceDirectiveDraft, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <p className="text-sm">
        Document status: <span className="uppercase">{status}</span>
      </p>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Generating…">
          Generate draft Advance Directive (PDF)
        </SubmitButton>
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
