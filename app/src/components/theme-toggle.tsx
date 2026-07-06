"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

// next-themes needs a client-only mount check — the server can't know the
// visitor's stored preference, so rendering the real state before hydration
// would mismatch and flip visibly.
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <div className="h-6 w-11" aria-hidden="true" />;
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Toggle dark mode"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="relative h-6 w-11 shrink-0 rounded-full border transition-colors"
      style={{
        background: isDark ? "var(--color-accent)" : "var(--color-border)",
        borderColor: "var(--color-border-strong)",
      }}
    >
      <span
        className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform"
        style={{ transform: isDark ? "translateX(1.375rem)" : "translateX(0.125rem)" }}
      />
    </button>
  );
}
