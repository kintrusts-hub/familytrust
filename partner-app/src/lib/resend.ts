import "server-only";
import { Resend } from "resend";

// Same lazy-construction + sendOrThrow pattern as ../app/src/lib/resend.ts —
// see that file's comments for why (build-time constructor throw, and the
// SDK not throwing on API-level failures).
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

const BUNDLE_INVITE_LABELS: Record<string, string> = {
  wills_bundle: "Wills bundle",
  trusts_bundle: "Trusts bundle",
};

// Channel Partner Program (GO_TO_MARKET.md §9.3 flow 2), sent from this app
// once a partner invites a customer. Points at NEXT_PUBLIC_CUSTOMER_SITE_URL
// (kintrusts.com), not this app's own URL — redemption happens in the main
// app's checkout flow, this app only reserves the credit and sends the email.
export async function sendPartnerCreditInviteEmail(to: string, businessName: string, bundleType: string) {
  const bundleLabel = BUNDLE_INVITE_LABELS[bundleType] ?? bundleType;
  const customerSiteUrl = process.env.NEXT_PUBLIC_CUSTOMER_SITE_URL ?? "https://kintrusts.com";

  const result = await getResend().emails.send({
    from: FROM_ADDRESS,
    to,
    subject: `${businessName} has gifted you a free ${bundleLabel} via KinTrusts`,
    text: `${businessName} has gifted you a free ${bundleLabel} estate plan via KinTrusts.\n\nSign up or sign in at ${customerSiteUrl} with this email address (${to}) and complete your questionnaire — your final documents will unlock automatically, no payment required.`,
  });
  if (result.error) {
    console.error("Resend send failed:", result.error);
    throw new Error(result.error.message);
  }
  return result.data;
}
