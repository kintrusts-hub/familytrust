"use client";

import { useActionState } from "react";
import { rejectTeamPartner, type ActionState } from "../actions";

export function RejectTeamPartnerButton({ partnerId }: { partnerId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(rejectTeamPartner, null);

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="partner_id" value={partnerId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded border px-3 py-1 text-xs text-red-700 hover:bg-red-50 disabled:cursor-not-allowed"
      >
        {pending ? "Rejecting…" : "Reject"}
      </button>
      {state?.error && <span className="text-xs text-red-600">{state.error}</span>}
    </form>
  );
}
