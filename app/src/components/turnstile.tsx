"use client";

import Script from "next/script";

// Implicit rendering: Cloudflare's script scans the page for
// .cf-turnstile and renders the widget into it, injecting a hidden
// <input name="cf-turnstile-response"> once solved — since it's inside
// the surrounding <form>, that value submits as normal form data with no
// React state/ref wiring needed. The matching server action reads it via
// formData.get("cf-turnstile-response") and passes it to Supabase as
// options.captchaToken (see lib/auth-actions.ts).
export function Turnstile() {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  if (!siteKey) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set — the Turnstile widget won't render.");
    }
    return null;
  }

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" async defer />
      <div className="cf-turnstile" data-sitekey={siteKey} data-theme="auto" />
    </>
  );
}
