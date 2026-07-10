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

// Verbatim copy of ../app/src/components/turnstile.tsx — see that file's
// comments for why explicit rendering (not implicit .cf-turnstile-scan) and
// why scriptReady is checked synchronously rather than only via Script's
// onLoad. Reuses the same Cloudflare Turnstile widget/site key as the main
// app (kintrusts.com and partner.kintrusts.com are both allowed hostnames
// on that one widget) — Supabase's Attack Protection only trusts one
// secret key project-wide, so this has to be the same widget, not a
// separate one.
export function Turnstile({ onStatusChange }: { onStatusChange?: (status: TurnstileStatus) => void }) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const containerRef = useRef<HTMLDivElement>(null);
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
