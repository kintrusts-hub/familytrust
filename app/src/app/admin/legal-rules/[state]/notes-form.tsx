"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { saveResearchNotes, type NotesActionState } from "./actions";

export function ResearchNotesForm({
  stateCode,
  documentType,
  label,
  defaultNotes,
  defaultLinks,
}: {
  stateCode: string;
  documentType: string;
  label: string;
  defaultNotes: string;
  defaultLinks: string;
}) {
  const [state, formAction] = useActionState<NotesActionState, FormData>(saveResearchNotes, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="state_code" value={stateCode} />
      <input type="hidden" name="document_type" value={documentType} />
      <p className="text-sm font-medium">{label} — Research Notes</p>

      <label className="block text-sm">
        Notes
        <textarea
          name="notes"
          rows={6}
          defaultValue={defaultNotes}
          placeholder="Paste requirements, nuances, etc. — e.g. from an AI research session"
          className="field-input mt-1 w-full"
        />
      </label>

      <label className="block text-sm">
        Links — one per line: URL, optionally followed by | Label (each is checked for a working
        link on save)
        <textarea
          name="links"
          rows={4}
          defaultValue={defaultLinks}
          placeholder="https://www.alabar.org/... | Alabama State Bar Brochure"
          className="field-input mt-1 w-full font-mono text-xs"
        />
      </label>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Saving…">Save notes</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Saved.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
