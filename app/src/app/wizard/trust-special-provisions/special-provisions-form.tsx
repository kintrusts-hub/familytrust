"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveTrustSpecialProvisions } from "./actions";

export function SpecialProvisionsForm({
  planId,
  defaultDistributionStyle,
  defaultIncludeSpendthrift,
  defaultIncludeNoContest,
}: {
  planId: string;
  defaultDistributionStyle: string;
  defaultIncludeSpendthrift: boolean;
  defaultIncludeNoContest: boolean;
}) {
  const [state, formAction] = useActionState(saveTrustSpecialProvisions, null);

  return (
    <form action={formAction} className="module-panel space-y-5 p-4">
      <input type="hidden" name="plan_id" value={planId} />

      <div>
        <h2 className="brand-heading mb-2 text-sm font-semibold">Distribution style</h2>
        <p className="text-muted mb-2 text-xs">
          How should beneficiaries receive their share of the trust?
          <HelperText questionKey="distribution_style" />
        </p>
        <select
          name="distribution_style"
          defaultValue={defaultDistributionStyle}
          className="field-input w-full"
        >
          <option value="outright">Outright, all at once</option>
          <option value="staggered">Staggered by age (e.g. 1/3 at 25, 30, 35)</option>
          <option value="hems">
            Health, education, maintenance &amp; support (HEMS) standard
          </option>
          <option value="discretionary">Fully at the trustee&apos;s discretion</option>
        </select>
      </div>

      <div className="space-y-2">
        <h2 className="brand-heading text-sm font-semibold">Other provisions</h2>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="include_spendthrift"
            defaultChecked={defaultIncludeSpendthrift}
            className="h-4 w-4"
          />
          Include a spendthrift clause
          <HelperText questionKey="spendthrift_clause" />
        </label>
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
      </div>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…">Save</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Saved.</span>}
      </div>
    </form>
  );
}
