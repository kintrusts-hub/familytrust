"use client";

import { useActionState, useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { inviteDirector, addExistingUserAsDirector, type ActionState } from "./actions";

export function NewDirectorForm() {
  const [mode, setMode] = useState<"invite" | "existing">("invite");
  const [inviteState, inviteAction] = useActionState<ActionState, FormData>(inviteDirector, null);
  const [existingState, existingAction] = useActionState<ActionState, FormData>(addExistingUserAsDirector, null);
  const state = mode === "invite" ? inviteState : existingState;

  return (
    <form action={mode === "invite" ? inviteAction : existingAction} className="module-panel space-y-3 p-4">
      <p className="text-sm font-medium">Add a director</p>

      <div className="flex gap-4 text-sm">
        <label className="inline-flex items-center gap-1">
          <input
            type="radio"
            checked={mode === "invite"}
            onChange={() => setMode("invite")}
          />
          Invite a new account
        </label>
        <label className="inline-flex items-center gap-1">
          <input
            type="radio"
            checked={mode === "existing"}
            onChange={() => setMode("existing")}
          />
          Link an existing partner-app user
        </label>
      </div>
      <p className="text-xs text-gray-500">
        {mode === "invite"
          ? "Sends an email invite to set a password. The director row is created once they accept."
          : "For someone who already has a partner-app login (e.g. an existing channel-partner owner who should also be a director) — links them immediately, no email sent."}
      </p>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          Business / group name
          <input name="business_name" required className="field-input mt-1 w-full" />
        </label>
        <label className="block text-sm">
          Email
          <input type="email" name="email" required className="field-input mt-1 w-full" />
        </label>
        <label className="block text-sm">
          Override commission %
          <input
            type="number"
            name="override_commission_percent"
            min={0}
            max={100}
            step="0.1"
            defaultValue={10}
            className="field-input mt-1 w-full"
          />
        </label>
      </div>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText={mode === "invite" ? "Inviting…" : "Linking…"}>
          {mode === "invite" ? "Send invite" : "Link account"}
        </SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Done.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
