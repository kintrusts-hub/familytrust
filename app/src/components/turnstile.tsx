"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: string;
          callback: (token: string) => void;
          "error-callback"?: () => void;
          "expired-callback"?: () => void;
        }
      ) => string;
      remove: (widgetId: string) => void;
    };
  }
}

export type TurnstileStatus = "pending" | "ready" | "error";

// Explicit rendering (window.turnstile.render), not the implicit
// .cf-turnstile-scan approach — implicit rendering has no way to tell the
// surrounding form "the token isn't ready yet," so a user could submit
// before the widget finishes (or after the token silently expires) and
// get Supabase's raw "captcha protection: request disallowed" error back.
// Explicit rendering's callback/error-callback/expired-callback let the
// sign-in page disable its submit button until a token actually exists.
export function Turnstile({ onStatusChange }: { onStatusChange?: (status: TurnstileStatus) => void }) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    if (!scriptLoaded || !siteKey || !containerRef.current || !window.turnstile) return;

    const widgetId = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      theme: "auto",
      callback: () => onStatusChange?.("ready"),
      "error-callback": () => onStatusChange?.("error"),
      "expired-callback": () => onStatusChange?.("pending"),
    });

    return () => {
      window.turnstile?.remove(widgetId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptLoaded, siteKey]);

  if (!siteKey) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set — the Turnstile widget won't render.");
    }
    return null;
  }

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
        onLoad={() => setScriptLoaded(true)}
      />
      <div ref={containerRef} />
    </>
  );
}
