"use client";

import { useFormStatus } from "react-dom";

// Like SubmitButton, but for destructive actions inside a form — intercepts
// the click with a native confirm() before letting the submit through.
// useFormStatus (not local state) is what tells us the request is actually
// in flight, since the same component instance stays mounted through the
// pending state.
export function ConfirmSubmitButton({
  confirmMessage,
  pendingText,
  children,
  className,
}: {
  confirmMessage: string;
  pendingText: string;
  children: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className={className}
      onClick={(e) => {
        if (!window.confirm(confirmMessage)) e.preventDefault();
      }}
    >
      {pending ? pendingText : children}
    </button>
  );
}
