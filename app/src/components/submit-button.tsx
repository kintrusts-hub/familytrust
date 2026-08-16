"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

// useFormStatus only reads the nearest parent <form>'s pending state, so this
// has to be its own component, not inlined in the form's own file.
export function SubmitButton({
  children,
  pendingText,
  disabled = false,
}: {
  children: ReactNode;
  pendingText: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} className="btn-primary disabled:cursor-not-allowed">
      {pending ? pendingText : children}
    </button>
  );
}
