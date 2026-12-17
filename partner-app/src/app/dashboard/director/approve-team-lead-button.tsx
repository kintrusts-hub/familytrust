"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { approveTeamLead, type ActionState } from "../actions";

export function ApproveTeamLeadButton({ teamLeadId }: { teamLeadId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(approveTeamLead, null);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="team_lead_id" value={teamLeadId} />
      <SubmitButton pendingText="Approving…">Approve</SubmitButton>
      {state?.error && <span className="text-xs text-red-600">{state.error}</span>}
    </form>
  );
}
