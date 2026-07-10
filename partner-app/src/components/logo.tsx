import Link from "next/link";

// Ported verbatim from ../app/src/components/logo.tsx — same K mark as the
// favicon (src/app/icon.svg), using var(--color-accent) so it follows the
// light/dark theme. "Partner Portal" is appended separately by whoever
// renders this (see layout.tsx) rather than baked in here, so the mark
// itself stays identical to the main app's.
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-2 ${className ?? ""}`}>
      <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="7" y="4" width="6" height="24" fill="var(--color-accent)" />
        <rect x="13" y="13" width="20" height="6" fill="var(--color-accent)" transform="rotate(-38.7 13 16)" />
        <rect x="13" y="13" width="20" height="6" fill="var(--color-accent)" transform="rotate(38.7 13 16)" />
      </svg>
      <span className="brand-heading text-xl font-semibold">KinTrusts</span>
    </Link>
  );
}
