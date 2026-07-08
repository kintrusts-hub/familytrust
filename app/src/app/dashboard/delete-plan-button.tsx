"use client";

import { useActionState } from "react";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { deletePlan } from "./actions";

export function DeletePlanButton({ planId }: { planId: string }) {
  const [, formAction] = useActionState(deletePlan, null);

  return (
    <form action={formAction}>
      <input type="hidden" name="plan_id" value={planId} />
      <ConfirmSubmitButton
        confirmMessage="Delete this plan and all of its documents? This can't be undone."
        pendingText="Deleting…"
        className="rounded border border-red-400 px-3 py-1 text-xs whitespace-nowrap text-red-700 hover:bg-red-50"
      >
        Delete plan
      </ConfirmSubmitButton>
    </form>
  );
}
