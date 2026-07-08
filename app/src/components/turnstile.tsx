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
  // Checked synchronously rather than waiting on Script's onLoad: sign-out
  // (lib/dal.ts) redirects to /sign-in via Next's client-side router, not a
  // full page reload, so on a return visit within the same document the
  // <script> tag from the earlier visit is already loaded and won't fire
  // onLoad again for this freshly mounted component — leaving the widget
  // stuck at "Verifying…" forever until a hard refresh. Polling covers the
  // genuine first-load case where the script is still in flight.
  const [scriptReady, setScriptReady] = useState(
    () => typeof window !== "undefined" && Boolean(window.turnstile)
  );

  useEffect(() => {
    if (scriptReady) return;
    let attempts = 0;
    const interval = setInterval(() => {
      attempts += 1;
      if (window.turnstile) {
        setScriptReady(true);
        clearInterval(interval);
      } else if (attempts >= 80) {
        // ~8s of polling with no script — treat as a load failure rather
        // than leaving the button disabled forever.
        clearInterval(interval);
        onStatusChange?.("error");
      }
    }, 100);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptReady]);

  useEffect(() => {
    if (!scriptReady || !siteKey || !containerRef.current || !window.turnstile) return;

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
  }, [scriptReady, siteKey]);

  if (!siteKey) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set — the Turnstile widget won't render.");
    }
    return null;
  }

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive" />
      <div ref={containerRef} />
    </>
  );
}
