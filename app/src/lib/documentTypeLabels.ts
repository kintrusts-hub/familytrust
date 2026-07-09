// UI labels for the document types the legal-rules ruleset covers today
// (lib/legalRules.ts's DEFAULT_RULES / getDocumentTypeRule callers). Shared
// between server and client admin components, so no "server-only" import.
export const RULESET_DOCUMENT_TYPES = [
  { value: "last_will", label: "Last Will and Testament" },
  { value: "durable_poa", label: "Durable Power of Attorney" },
  { value: "healthcare_poa", label: "Healthcare Power of Attorney" },
  { value: "advance_directive", label: "Advance Directive" },
  { value: "rlt", label: "Revocable Living Trust" },
  { value: "pour_over_will", label: "Pour-Over Will" },
] as const;
