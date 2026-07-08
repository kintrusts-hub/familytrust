"use client";

import { useActionState } from "react";
import { submitContactForm, type ActionState } from "./actions";
import { SubmitButton } from "@/components/submit-button";

export function ContactForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(submitContactForm, null);

  if (state?.success) {
    return (
      <p className="module-panel p-5 text-sm">
        Thanks — your message has been sent. We&apos;ll get back to you soon.
      </p>
    );
  }

  return (
    <form action={formAction} className="module-panel space-y-3 p-5">
      <label className="block text-sm">
        Name
        <input name="name" required className="field-input mt-1 w-full" />
      </label>
      <label className="block text-sm">
        Email
        <input type="email" name="email" required className="field-input mt-1 w-full" />
      </label>
      <label className="block text-sm">
        Message
        <textarea name="message" required rows={5} className="field-input mt-1 w-full" />
      </label>
      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      <SubmitButton pendingText="Sending…">Send message</SubmitButton>
    </form>
  );
}
