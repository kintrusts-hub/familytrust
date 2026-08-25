"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/submit-button";
import { promoteChannelPartnerToDirector, type ActionState } from "../../directors/actions";

export function PromoteToDirectorForm({
  partnerId,
  defaultBusinessName,
}: {
  partnerId: string;
  defaultBusinessName: string;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(promoteChannelPartnerToDirector, null);

  return (
    <form action={formAction} className="module-panel space-y-3 p-4">
      <input type="hidden" name="partner_id" value={partnerId} />
      <p className="text-sm font-medium">Promote to Director</p>
      <p className="text-xs text-gray-500">
        Keeps this partner&apos;s existing channel-partner business under the same login — a director can
        also independently run their own business.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          Director business/group name
          <input
            name="business_name"
            defaultValue={defaultBusinessName}
            required
            className="field-input mt-1 w-full"
          />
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
        <SubmitButton pendingText="Promoting…">Promote to Director</SubmitButton>
        {state?.success && <span className="text-sm text-green-700">Done.</span>}
        {state?.error && <span className="text-sm text-red-600">{state.error}</span>}
      </div>
    </form>
  );
}
