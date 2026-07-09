"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { HelperText } from "@/components/helper-text";
import { addAuthorizedPerson, removeAuthorizedPerson, generateHipaaDraft } from "./actions";

export function AddAuthorizedPersonForm({ planId }: { planId: string }) {
  const [state, formAction] = useActionState(addAuthorizedPerson, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <h2 className="brand-heading text-sm font-semibold">Add an authorized person</h2>
      <label className="block text-sm">
        Full legal name
        <HelperText questionKey="hipaa_authorized_persons" />
        <input name="person_name" required className="field-input mt-1 w-full" />
      </label>
      <label className="block text-sm">
        Relationship to you (optional)
        <input
          name="person_relationship"
          placeholder="e.g. spouse, daughter, friend"
          className="field-input mt-1 w-full"
        />
      </label>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Adding…">Add</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Added.</span>}
      </div>
    </form>
  );
}

export function AuthorizedPersonsList({
  planId,
  people,
}: {
  planId: string;
  people: { roleId: string; name: string; relationship: string }[];
}) {
  if (!people.length) {
    return <p className="text-muted text-sm">No one has been authorized yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {people.map((p) => (
        <li key={p.roleId} className="module-panel flex items-center justify-between p-3 text-sm">
          <span>
            {p.name}
            {p.relationship && <span className="text-muted"> ({p.relationship})</span>}
          </span>
          <form action={removeAuthorizedPerson}>
            <input type="hidden" name="plan_id" value={planId} />
            <input type="hidden" name="role_id" value={p.roleId} />
            <button type="submit" className="text-muted text-xs underline">
              Remove
            </button>
          </form>
        </li>
      ))}
    </ul>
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
  const [state, formAction] = useActionState(generateHipaaDraft, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="plan_id" value={planId} />
      <p className="text-sm">
        Document status: <span className="uppercase">{status}</span>
      </p>
      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Generating…">Generate draft HIPAA Authorization (PDF)</SubmitButton>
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
