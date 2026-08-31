"use client";

import { useState } from "react";

// Local-only checkbox state — nothing is persisted. Funding assistance is
// documents-only for v1 (no per-asset tracker backend), so this is just a
// reading aid that resets on reload, not a saved progress tracker.
export function ChecklistItem({ children }: { children: React.ReactNode }) {
  const [checked, setChecked] = useState(false);

  return (
    <label className="flex items-start gap-2 py-1 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => setChecked(e.target.checked)}
        className="mt-0.5 shrink-0"
      />
      <span className={checked ? "text-muted line-through" : ""}>{children}</span>
    </label>
  );
}
