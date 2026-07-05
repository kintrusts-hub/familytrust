import "server-only";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_ADDRESS = process.env.RESEND_FROM_ADDRESS ?? "onboarding@resend.dev";

// WILLS_REQUIREMENTS.md §9: simple annual "review your documents" email.
// Not wired to a scheduler yet — that needs a Vercel Cron job (or Supabase
// scheduled function) calling this on a per-plan cadence, which is a
// follow-on to this vertical slice, not built here.
export async function sendReviewReminderEmail(to: string) {
  return resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: "Time to review your estate plan",
    text: "It's been a year since you created your documents. Life changes — marriage, a new child, a move — can mean your will and related documents need an update. Sign in to review yours.",
  });
}

export async function sendOrderReceiptEmail(to: string, amountCents: number) {
  return resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject: "Your documents are ready",
    text: `Payment received: $${(amountCents / 100).toFixed(2)}. Your final, signing-ready documents are available in your dashboard.`,
  });
}
