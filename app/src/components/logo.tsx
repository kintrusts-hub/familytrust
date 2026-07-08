import Link from "next/link";

// Icon + wordmark lockup — the K mark mirrors the shipped favicon
// (src/app/icon.svg) exactly, but uses var(--color-accent) instead of a
// hardcoded hex so it follows the light/dark theme like everything else,
// which a standalone .svg file can't do.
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
