import { HELPER_TEXT } from "@/lib/helper-text-content";

// Hover/focus tooltip for static field explanations (helper-text-content.ts).
// No client state or network call needed — the text is fixed per questionKey.
export function HelperText({ questionKey }: { questionKey: string }) {
  const text = HELPER_TEXT[questionKey];
  if (!text) return null;

  return (
    <span className="group relative ml-1 inline-block align-middle">
      <span
        tabIndex={0}
        className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-gray-400 text-[10px] leading-none text-gray-500"
        aria-label="Why do we ask this?"
      >
        ?
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-10 mt-1 hidden w-64 rounded bg-gray-800 p-2 text-xs leading-snug text-white group-hover:block group-focus-within:block"
      >
        {text}
      </span>
    </span>
  );
}
