"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { RULESET_DOCUMENT_TYPES } from "@/lib/documentTypeLabels";
import { createCertification, type CertificationActionState } from "./certification-actions";

export function CertificationForm({ stateCode }: { stateCode: string }) {
  const [state, formAction] = useActionState<CertificationActionState, FormData>(createCertification, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="state_code" value={stateCode} />
      <p className="text-sm font-medium">Upload a signed certification letter</p>
      <p className="text-muted text-xs">
        Covers whichever document types you check below. Approving any of them for this state will
        require picking this certification (or another one that also covers it).
      </p>

      <fieldset className="flex flex-wrap gap-4 text-sm">
        {RULESET_DOCUMENT_TYPES.map((d) => (
          <label key={d.value} className="flex items-center gap-2">
            <input type="checkbox" name="document_types" value={d.value} />
            {d.label}
          </label>
        ))}
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          Date signed
          <input type="date" name="signed_date" required className="field-input mt-1 w-full" />
        </label>

        <label className="block text-sm">
          Signed letter (PDF)
          <input
            type="file"
            name="letter"
            accept="application/pdf"
            required
            className="field-input mt-1 w-full"
          />
        </label>
      </div>

      <label className="block text-sm">
        Notes (optional)
        <textarea name="notes" rows={2} className="field-input mt-1 w-full" />
      </label>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Uploading…">Upload certification</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Uploaded.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
