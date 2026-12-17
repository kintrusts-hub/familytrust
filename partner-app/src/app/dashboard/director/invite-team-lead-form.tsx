"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { inviteTeamLead, type ActionState } from "../actions";

export function InviteTeamLeadForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(inviteTeamLead, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <p className="text-sm font-medium">Invite a Team Lead</p>
      <p className="text-muted text-xs">
        They&apos;ll get an email to set up their own account as a Team Lead reporting to you. Their
        account needs your approval (or KinTrusts&apos;) before it&apos;s active — then they can recruit
        their own partners.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          Business name
          <input name="business_name" required className="field-input mt-1 w-full" />
        </label>
        <label className="block text-sm">
          Email
          <input type="email" name="email" required className="field-input mt-1 w-full" />
        </label>
      </div>

      <div className="flex items-center gap-2">
        <SubmitButton pendingText="Sending…">Send invite</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Invite sent.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
