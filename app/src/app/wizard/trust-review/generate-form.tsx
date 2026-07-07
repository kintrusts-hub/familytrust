"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { StatusBadge } from "@/components/status-badge";
import { generateTrustDraft } from "./actions";

export function GenerateDraftForm({
  planId,
  documents,
}: {
  planId: string;
  documents: { label: string; status: string; downloadUrl: string | null; documentCode?: string }[];
}) {
  const [state, formAction] = useActionState(generateTrustDraft, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <ul className="space-y-2 text-sm">
        {documents.map((doc) => (
          <li key={doc.label} className="flex items-center justify-between gap-3">
            <span>{doc.label}</span>
            <span className="flex items-center gap-3">
              <StatusBadge status={doc.status} />
              {doc.downloadUrl && (
                <a href={doc.downloadUrl} className="text-xs underline">
                  download
                </a>
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Generating…">
          Generate draft Trust bundle (3 PDFs)
        </SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Generated.</span>}
      </div>
    </form>
  );
}
