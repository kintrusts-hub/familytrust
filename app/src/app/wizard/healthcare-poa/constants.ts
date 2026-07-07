// Plain constant, kept out of actions.ts — a "use server" module may only
// export async functions (see wizard/poa/constants.ts for the bug this
// avoids repeating).
export const HEALTHCARE_POWERS = [
  "Consent to, refuse, or withdraw any type of medical care, treatment, service, or procedure",
  "Access and review my medical records",
  "Select, employ, or discharge health care providers",
  "Admit or discharge me from any hospital, hospice, nursing home, or other medical facility",
  "Make decisions about life-sustaining treatment",
  "Make decisions about organ or tissue donation",
  "Authorize an autopsy",
] as const;
