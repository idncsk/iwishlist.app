import { randomInt, randomUUID } from "node:crypto";

// No 0/o, 1/l/i: easy to read aloud and type from a printed invitation.
const SHARE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export const SHARE_CODE_LENGTH = 8;
export const SHARE_CODE_RE = new RegExp(`^[${SHARE_ALPHABET}]{${SHARE_CODE_LENGTH}}$`);

/** Short, unguessable, typeable code (31^8 ≈ 8.5·10^11). PRD SHARE-1. */
export function newShareCode(): string {
  let s = "";
  for (let i = 0; i < SHARE_CODE_LENGTH; i++) s += SHARE_ALPHABET[randomInt(SHARE_ALPHABET.length)];
  return s;
}

export function newId(): string {
  return randomUUID();
}

/** Today's date as YYYY-MM-DD in the server's timezone (set TZ in deployment). */
export function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
