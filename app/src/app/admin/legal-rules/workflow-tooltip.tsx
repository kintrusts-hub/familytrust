// Same hover/focus pattern as components/helper-text.tsx, but wider — this
// explains a multi-step workflow with a worked example, not a one-line
// field hint, so the standard w-64 tooltip box would be too cramped.
export function WorkflowTooltip() {
  return (
    <span className="group relative ml-1 inline-block align-middle">
      <span
        tabIndex={0}
        className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-gray-400 text-[10px] leading-none text-gray-500"
        aria-label="How does this work?"
      >
        ?
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-10 mt-1 hidden w-96 rounded bg-gray-800 p-3 text-xs leading-snug text-white group-hover:block group-focus-within:block"
      >
        <strong>Example:</strong> say your attorney confirms Texas requires a Durable POA to be
        notarized <em>and</em> signed by 2 witnesses. Enter State = Texas, Document type = Durable
        POA, Witness count = 2, check &quot;Notarization required&quot;, and add the citation —
        click &quot;Add draft rule&quot; and it appears below as DRAFT. Nothing changes yet.
        <br />
        <br />
        Once someone checks the citation and clicks <strong>Approve</strong>, the next Durable POA
        generated for a Texas plan prints 2 witness blocks plus the notary block, instead of the
        old default (notary only). Approving automatically retires whatever rule previously covered
        that state + document type, so only one rule is ever active per pair.
      </span>
    </span>
  );
}
