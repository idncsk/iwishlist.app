import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { account, user } from "@/db/schema";
import { findSiteByHost, getDefaultSite } from "@/lib/sites";

/**
 * Meta "Data Deletion Request Callback" (PRD AUTH-10). Meta POSTs a
 * signed_request when someone removes the app in their Facebook settings; we
 * verify it with the app secret, delete the linked user, and return a status
 * URL + confirmation code.
 * https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback
 */

function b64urlDecode(s: string) {
  return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function parseSignedRequest(signed: string, secret: string): { user_id?: string } | null {
  const [sig, payload] = signed.split(".", 2);
  if (!sig || !payload) return null;
  const expected = createHmac("sha256", secret).update(payload).digest();
  const got = b64urlDecode(sig);
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return null;
  try {
    const data = JSON.parse(b64urlDecode(payload).toString("utf8"));
    return data?.algorithm?.toUpperCase() === "HMAC-SHA256" ? data : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const secret = process.env.FACEBOOK_APP_SECRET;
  if (!secret) return Response.json({ error: "not configured" }, { status: 503 });

  const form = await req.formData().catch(() => null);
  const signed = form?.get("signed_request");
  const data = typeof signed === "string" ? parseSignedRequest(signed, secret) : null;
  if (!data?.user_id) return Response.json({ error: "invalid signed_request" }, { status: 400 });

  const linked = db
    .select({ userId: account.userId })
    .from(account)
    .where(and(eq(account.providerId, "facebook"), eq(account.accountId, String(data.user_id))))
    .get();
  if (linked) {
    // Cascades to sessions, accounts, lists, items and reservations.
    db.delete(user).where(eq(user.id, linked.userId)).run();
  }

  const code = randomBytes(8).toString("hex");
  const site = findSiteByHost(req.headers.get("host")) ?? getDefaultSite();
  return Response.json({ url: `${site.origin}/data-deletion?code=${code}`, confirmation_code: code });
}
