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
        className="text-muted text-xs underline"
      >
        Delete plan
      </ConfirmSubmitButton>
    </form>
  );
}
