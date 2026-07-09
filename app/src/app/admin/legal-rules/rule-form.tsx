"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { US_STATES } from "@/lib/usStates";
import { createRule, type ActionState } from "./actions";
import { WorkflowTooltip } from "./workflow-tooltip";

const DOCUMENT_TYPES = [
  { value: "last_will", label: "Last Will and Testament" },
  { value: "durable_poa", label: "Durable Power of Attorney" },
  { value: "healthcare_poa", label: "Healthcare Power of Attorney" },
  { value: "advance_directive", label: "Advance Directive" },
];

export function CreateRuleForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(createRule, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <p className="text-sm font-medium">
        Add a rule (starts as Draft — has no effect until approved)
        <WorkflowTooltip />
      </p>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          State
          <select name="state_code" required className="field-input mt-1 w-full">
            {US_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          Document type
          <select name="document_type" required className="field-input mt-1 w-full">
            {DOCUMENT_TYPES.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm">
          Witness count
          <input
            type="number"
            name="witness_count"
            min={0}
            max={10}
            placeholder="e.g. 2"
            className="field-input mt-1 w-full"
          />
        </label>

        <label className="block text-sm">
          Minimum age
          <input
            type="number"
            name="minimum_age"
            min={0}
            max={100}
            placeholder="e.g. 18"
            className="field-input mt-1 w-full"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="notarization_required" />
          Notarization required
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="self_proving_affidavit_available" />
          Self-proving affidavit available
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="statutory_form_required" />
          Statutory form required
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="holographic_wills_allowed" />
          Holographic wills allowed
        </label>
      </div>

      <label className="block text-sm">
        Statutory form reference (optional)
        <input
          name="statutory_form_text_ref"
          placeholder="e.g. Cal. Prob. Code § 4701"
          className="field-input mt-1 w-full"
        />
      </label>

      <label className="block text-sm">
        Source citation (required — this is what a reviewer checks before approving)
        <input
          name="rule_source_citation"
          required
          placeholder="e.g. 755 ILCS 5/4-3"
          className="field-input mt-1 w-full"
        />
      </label>

      <label className="block text-sm">
        Source URL (optional — link to the actual statute, checked for a working link on save)
        <input
          type="url"
          name="rule_source_url"
          placeholder="e.g. https://www.ilga.gov/legislation/ilcs/..."
          className="field-input mt-1 w-full"
        />
      </label>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…">Add draft rule</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Added.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
