"use client";

import { useState } from "react";

// Claude-powered "why do we ask this?" helper (TECHNICAL_SPEC.md §0).
// Fetches on demand rather than on every render, since it's an LLM call.
export function HelperText({ questionKey }: { questionKey: string }) {
  const [text, setText] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    if (text) {
      setText(null); // toggle closed
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/helper-text?q=${encodeURIComponent(questionKey)}`);
      const data = await res.json();
      setText(data.text ?? "No explanation available.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={load}
        className="text-xs text-blue-600 underline"
        disabled={loading}
      >
        {loading ? "Loading…" : text ? "Hide explanation" : "Why do we ask this?"}
      </button>
      {text && <p className="mt-1 rounded bg-gray-50 p-2 text-xs text-gray-700">{text}</p>}
    </div>
  );
}
