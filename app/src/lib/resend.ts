import "server-only";
import { Resend } from "resend";

// Same lazy-construction fix as lib/stripe.ts — Resend's constructor also
// throws immediately if no API key is present, which would otherwise break
// the Next.js build itself.
let _resend: Resend | null = null;

function getResend(): Resend {
  if (!_resend) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not set — see .env.example");
    }
    _resend = new Resend(process.env.RESEND_API_KEY);
  }
  return _resend;
}

const FROM_ADDRESS = process.env.RESEND_FROM_ADDRESS ?? "onboarding@resend.dev";

// The Resend SDK's emails.send() resolves to { data, error } — it does NOT
// throw for API-level failures (invalid/unverified from address, bad API
// key, quota exceeded, etc.), only for actual network failures. Every
// caller in this file needs to check .error itself and throw, or a failed
// send silently looks like a success to everything downstream (the bug
// that shipped initially — see git history).
async function sendOrThrow(payload: Parameters<Resend["emails"]["send"]>[0]) {
  const result = await getResend().emails.send(payload);
  if (result.error) {
    console.error("Resend send failed:", result.error);
    throw new Error(result.error.message);
  }
  return result.data;
}

// WILLS_REQUIREMENTS.md §9: simple annual "review your documents" email.
// Not wired to a scheduler yet — that needs a Vercel Cron job (or Supabase
// scheduled function) calling this on a per-plan cadence, which is a
// follow-on to this vertical slice, not built here.
export async function sendReviewReminderEmail(to: string) {
  return sendOrThrow({
    from: FROM_ADDRESS,
    to,
    subject: "Time to review your estate plan",
    text: "It's been a year since you created your documents. Life changes — marriage, a new child, a move — can mean your will and related documents need an update. Sign in to review yours.",
  });
}

export async function sendOrderReceiptEmail(to: string, amountCents: number) {
  return sendOrThrow({
    from: FROM_ADDRESS,
    to,
    subject: "Your documents are ready",
    text: `Payment received: $${(amountCents / 100).toFixed(2)}. Your final, signing-ready documents are available in your dashboard.`,
  });
}

const BUNDLE_INVITE_LABELS: Record<string, string> = {
  wills_bundle: "Wills bundle",
  trusts_bundle: "Trusts bundle",
};

// Channel Partner Program (GO_TO_MARKET.md §9.3 flow 2) — sent when a
// partner credit moves from 'available' to 'invited'. Eventually this should
// go out from mail.partner.kintrusts.com (§9.1) once the partner portal
// exists; for now it's sent from the main app's own Resend config, since
// this admin-driven flow (see admin/channel-partners/actions.ts) is
// standing in for that portal until it's built.
export async function sendPartnerCreditInviteEmail(
  to: string,
  businessName: string,
  bundleType: string
) {
  const bundleLabel = BUNDLE_INVITE_LABELS[bundleType] ?? bundleType;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kintrusts.com";
  return sendOrThrow({
    from: FROM_ADDRESS,
    to,
    subject: `${businessName} has gifted you a free ${bundleLabel} via KinTrusts`,
    text: `${businessName} has gifted you a free ${bundleLabel} estate plan via KinTrusts.\n\nSign up or sign in at ${siteUrl} with this email address (${to}) and complete your questionnaire — your final documents will unlock automatically, no payment required.`,
  });
}

const SUPPORT_ADDRESS = "support@kintrusts.com";

// replyTo is the sender's own address, so support can just hit reply
// instead of copy-pasting their email out of the message body.
export async function sendContactMessage(params: { name: string; email: string; message: string }) {
  return sendOrThrow({
    from: FROM_ADDRESS,
    to: SUPPORT_ADDRESS,
    replyTo: params.email,
    subject: `Contact form: ${params.name}`,
    text: `From: ${params.name} <${params.email}>\n\n${params.message}`,
  });
}
