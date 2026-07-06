"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

// useFormStatus only reads the nearest parent <form>'s pending state, so this
// has to be its own component, not inlined in the form's own file.
export function SubmitButton({ children, pendingText }: { children: ReactNode; pendingText: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="btn-primary disabled:cursor-not-allowed">
      {pending ? pendingText : children}
    </button>
  );
}
