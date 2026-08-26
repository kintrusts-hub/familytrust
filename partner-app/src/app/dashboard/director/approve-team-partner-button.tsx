"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { approveTeamPartner, type ActionState } from "../actions";

export function ApproveTeamPartnerButton({ partnerId }: { partnerId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(approveTeamPartner, null);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="partner_id" value={partnerId} />
      <SubmitButton pendingText="Approving…">Approve</SubmitButton>
      {state?.error && <span className="text-xs text-red-600">{state.error}</span>}
    </form>
  );
}
