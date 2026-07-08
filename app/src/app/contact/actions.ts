"use server";

import { sendContactMessage } from "@/lib/resend";

export type ActionState = { success: boolean; error?: string } | null;

export async function submitContactForm(_prevState: ActionState, formData: FormData): Promise<ActionState> {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const message = String(formData.get("message") || "").trim();

  if (!name || !email || !message) {
    return { success: false, error: "Please fill in your name, email, and message." };
  }

  try {
    await sendContactMessage({ name, email, message });
  } catch {
    return {
      success: false,
      error: "Something went wrong sending your message. Please email us directly at support@kintrusts.com.",
    };
  }

  return { success: true };
}
