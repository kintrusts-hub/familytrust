// (document_type -> state codes) pulled out of AI-assisted research and held
// back from bulk-approve because each needs an actual legal judgment call,
// not just a source-URL check: LA's civil-law formalities differ structurally
// from the other 50 states across three document types; MA/NY have no
// living-will statute at all (placeholder content pending a policy decision);
// DE/UT advance-directive statutes were rewritten within the last ~18 months
// and the research flagged its own citations as low-confidence; the rest are
// narrower field-level uncertainties (an unconfirmed form-mandate reading, a
// witness/notary rule the research couldn't verify against primary text).
// Exported so the state page can label these rows instead of just silently
// skipping them.
//
// Lives outside actions.ts (a "use server" file) because Next.js requires
// every export of a "use server" module to be an async function — these are
// a plain constant and a sync helper, shared by both the server action and
// the page that renders the "needs manual review" labels.
export const BULK_APPROVE_SKIP: Record<string, string[]> = {
  last_will: ["LA"],
  pour_over_will: ["LA"],
  rlt: ["LA", "NY", "RI", "OK"],
  advance_directive: ["MA", "NY", "DE", "UT", "AL", "DC", "NM", "IA", "ID", "NE", "NH", "RI"],
  durable_poa: ["TN"],
  healthcare_poa: ["LA"],
};

export function isBulkApproveEligible(documentType: string, stateCode: string): boolean {
  return !(BULK_APPROVE_SKIP[documentType] ?? []).includes(stateCode);
}
