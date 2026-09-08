import "server-only";
import { randomBytes } from "crypto";

// Random, unambiguous (no 0/O/1/I) codes — this ends up in a public,
// shareable link (kintrusts.com/sign-up?ref=CODE), so it needs to be easy
// to type/read correctly, not just unique.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode(length: number): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

export function generateReferralCode(): string {
  return randomCode(8);
}
