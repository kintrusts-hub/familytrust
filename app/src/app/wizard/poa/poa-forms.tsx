"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { saveAgent, savePowers, generatePoaDraft } from "./actions";
import { POA_POWERS } from "./constants";

export function AgentForm({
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
  const [state, formAction] = useActionState(saveAgent, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />

      <h2 className="brand-heading text-sm font-semibold">Primary agent</h2>
      <label className="block text-sm">
        Full legal name
        <HelperText questionKey="agent_selection" />
        <input
          name="primary_name"
          defaultValue={defaultPrimaryName}
          required
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Address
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
          placeholder="e.g. spouse, sibling, friend"
          className="field-input mt-1 w-full"
        />
      </label>

      <h2 className="brand-heading mt-4 text-sm font-semibold">Alternate agent (optional)</h2>
      <label className="block text-sm">
        Full legal name
        <input name="alternate_name" defaultValue={defaultAlternateName} className="field-input mt-1 w-full" />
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
          placeholder="e.g. spouse, sibling, friend"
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

export function PowersForm({
  planId,
  defaultPowers,
  defaultEffective,
}: {
  planId: string;
  defaultPowers: string[];
  defaultEffective: "immediately" | "incapacity";
}) {
  const [state, formAction] = useActionState(savePowers, null);

  return (
    <form action={formAction} className="module-panel space-y-4 p-4">
      <input type="hidden" name="plan_id" value={planId} />

      <div>
        <h2 className="brand-heading mb-2 text-sm font-semibold">Powers granted</h2>
        <p className="text-muted mb-2 text-xs">
          Choose the matters your agent can act on your behalf for.
          <HelperText questionKey="poa_powers" />
        </p>
        <div className="space-y-2">
          {POA_POWERS.map((power) => (
            <label key={power} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="powers"
                value={power}
                defaultChecked={defaultPowers.includes(power)}
                className="h-4 w-4"
              />
              {power}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h2 className="brand-heading mb-2 text-sm font-semibold">When it takes effect</h2>
        <HelperText questionKey="poa_durability" />
        <div className="mt-1 space-y-1">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="effective"
              value="immediately"
              defaultChecked={defaultEffective === "immediately"}
              className="h-4 w-4"
            />
            Immediately upon signing
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name="effective"
              value="incapacity"
              defaultChecked={defaultEffective === "incapacity"}
              className="h-4 w-4"
            />
            Only if I become incapacitated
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
  const [state, formAction] = useActionState(generatePoaDraft, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <p className="text-sm">
        Document status: <span className="uppercase">{status}</span>
      </p>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Generating…">Generate draft Durable POA (PDF)</SubmitButton>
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
