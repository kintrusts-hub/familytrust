"use client";

import { useActionState } from "react";
import { ConfirmSubmitButton } from "@/components/confirm-submit-button";
import { requestAccountDeletion, cancelAccountDeletion } from "./danger-actions";

const GRACE_PERIOD_DAYS = 30;

export function DangerZone({ deletionRequestedAt }: { deletionRequestedAt: string | null }) {
  const [, requestAction] = useActionState(requestAccountDeletion, null);
  const [, cancelAction] = useActionState(cancelAccountDeletion, null);

  if (deletionRequestedAt) {
    const purgeDate = new Date(deletionRequestedAt);
    purgeDate.setDate(purgeDate.getDate() + GRACE_PERIOD_DAYS);

    return (
      <div className="module-panel space-y-3 border-red-300 p-4">
        <h2 className="brand-heading text-sm font-semibold text-red-700">Account deletion pending</h2>
        <p className="text-sm">
          Your account and all of its data are scheduled to be permanently deleted on{" "}
          {purgeDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}.
        </p>
        <form action={cancelAction}>
          <button type="submit" className="btn-secondary text-sm">
            Cancel deletion request
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="module-panel space-y-3 border-red-300 p-4">
      <h2 className="brand-heading text-sm font-semibold text-red-700">Danger zone</h2>
      <p className="text-muted text-sm">
        Deleting your account removes all of your plans, documents, and profile information. This
        happens {GRACE_PERIOD_DAYS} days after you request it — you can cancel any time before
        then. Paid order records are kept for accounting purposes, with your personal information
        removed from them.
      </p>
      <form action={requestAction}>
        <ConfirmSubmitButton
          confirmMessage={`Request deletion of your account? Your account and all data will be permanently deleted in ${GRACE_PERIOD_DAYS} days unless you cancel.`}
          pendingText="Requesting…"
          className="rounded border border-red-400 px-4 py-2 text-sm text-red-700 hover:bg-red-50"
        >
          Delete my account
        </ConfirmSubmitButton>
      </form>
    </div>
  );
}
