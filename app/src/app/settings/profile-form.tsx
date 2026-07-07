"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { saveProfile } from "./actions";

export function ProfileForm({
  defaultFirstName,
  defaultLastName,
}: {
  defaultFirstName: string;
  defaultLastName: string;
}) {
  const [state, formAction] = useActionState(saveProfile, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <h2 className="brand-heading text-sm font-semibold">Your name</h2>
      <label className="block text-sm">
        First name
        <input
          name="first_name"
          defaultValue={defaultFirstName}
          className="field-input mt-1 w-full"
        />
      </label>
      <label className="block text-sm">
        Last name
        <input
          name="last_name"
          defaultValue={defaultLastName}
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
