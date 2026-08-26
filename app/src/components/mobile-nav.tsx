"use client";

import { useState } from "react";
import Link from "next/link";

const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg {...ICON_PROPS} className={className} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

// Split out of Header (a Server Component reading auth state) since the
// open/closed state needs a client component — the auth-derived link list
// is passed in as props rather than re-fetched here.
export function MobileNav({
  isAuthed,
  isAdmin,
  signOutAction,
}: {
  isAuthed: boolean;
  isAdmin: boolean;
  signOutAction: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="sm:hidden">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors"
        style={{ borderColor: "var(--color-border-strong)", color: "var(--color-foreground)" }}
      >
        {open ? <CloseIcon className="h-4 w-4" /> : <MenuIcon className="h-4 w-4" />}
      </button>

      {open && (
        <nav
          className="absolute inset-x-0 top-full z-40 flex flex-col gap-1 px-6 py-4 text-sm"
          style={{
            background: "var(--color-background-elevated)",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <Link href="/learn" className="py-2" onClick={close}>
            Learn
          </Link>
          <Link href="/pricing" className="py-2" onClick={close}>
            Pricing
          </Link>
          <a
            href="https://partner.kintrusts.com"
            target="_blank"
            rel="noopener noreferrer"
            className="py-2"
            onClick={close}
          >
            Partners
          </a>
          {isAuthed ? (
            <>
              <Link href="/dashboard" className="py-2" onClick={close}>
                Dashboard
              </Link>
              <Link href="/settings" className="py-2" onClick={close}>
                Settings
              </Link>
              {isAdmin && (
                <Link href="/admin" className="py-2" onClick={close}>
                  Admin
                </Link>
              )}
              <form action={signOutAction}>
                <button type="submit" className="text-muted py-2 text-left">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <Link href="/sign-in" className="py-2" onClick={close}>
              Sign in
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
