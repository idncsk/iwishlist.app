import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Remembers that this browser entered the right password for a protected or
 * private list. The cookie value is an HMAC over the list id and its current
 * password hash, so changing the password invalidates old unlocks.
 */

const secret = () => process.env.BETTER_AUTH_SECRET ?? process.env.AUTH_SECRET ?? "dev-secret";
const cookieName = (listId: string) => `unlock_${listId}`;

function sign(listId: string, passwordHash: string) {
  return createHmac("sha256", secret()).update(`${listId}:${passwordHash}`).digest("base64url");
}

export async function isUnlocked(listId: string, passwordHash: string | null): Promise<boolean> {
  if (!passwordHash) return true;
  const value = (await cookies()).get(cookieName(listId))?.value;
  if (!value) return false;
  const expected = Buffer.from(sign(listId, passwordHash));
  const got = Buffer.from(value);
  return got.length === expected.length && timingSafeEqual(got, expected);
}

export async function setUnlocked(listId: string, passwordHash: string) {
  (await cookies()).set(cookieName(listId), sign(listId, passwordHash), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 90,
  });
}
