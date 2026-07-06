// Plain constant, kept out of actions.ts — a "use server" module may only
// export async functions, so a runtime value like this array has to live in
// its own file (type-only exports are fine there since they're erased at
// compile time, but this array is a real export).
export const POA_POWERS = [
  "Real property transactions",
  "Tangible personal property transactions",
  "Banking and other financial institution transactions",
  "Business operating transactions",
  "Insurance and annuity transactions",
  "Retirement plan transactions",
  "Tax matters",
  "Gifts",
  "Claims and litigation",
  "Personal and family maintenance",
] as const;
