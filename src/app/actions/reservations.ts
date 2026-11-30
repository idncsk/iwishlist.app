"use server";
import { verifyPassword } from "better-auth/crypto";
import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { reservation, wishlist, wishlistItem } from "@/db/schema";
import { newId } from "@/lib/lists/ids";
import { getListByCode } from "@/lib/lists/public";
import { isUnlocked, setUnlocked } from "@/lib/lists/unlock";
import { rateLimit } from "@/lib/rate-limit";
import { getUser } from "@/lib/session";

export type ReserveError =
  | "signin"
  | "locked"
  | "notFound"
  | "own"
  | "closed"
  | "taken"
  | "already"
  | "rateLimited"
  | "wrongPassword";

type Result = { ok: true } | { ok: false; error: ReserveError };

/** Client IP for rate limiting; forwarded headers are trusted only behind nginx (TRUST_PROXY=true). */
async function clientIp() {
  const h = await headers();
  if (process.env.TRUST_PROXY !== "true") return "direct";
  return h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

/** Checks the list password and remembers the unlock in a signed cookie (PRD §3.6, RES-7). */
export async function unlockList(code: string, password: string): Promise<Result> {
  const list = getListByCode(code);
  if (!list) return { ok: false, error: "notFound" };
  if (!list.passwordHash) return { ok: true };

  const ip = await clientIp();
  if (!rateLimit(`unlock:${ip}`, 30, 10 * 60_000) || !rateLimit(`unlock:${ip}:${list.id}`, 8, 10 * 60_000)) {
    return { ok: false, error: "rateLimited" };
  }
  const ok = await verifyPassword({ hash: list.passwordHash, password: password.slice(0, 64) });
  if (!ok) return { ok: false, error: "wrongPassword" };
  await setUnlocked(list.id, list.passwordHash);
  revalidatePath(`/l/${code}`);
  return { ok: true };
}

/**
 * Reserves one unit of an item for the signed-in user. The availability
 * check and insert run in one SQLite transaction (synchronous, serialized),
 * so two people can never both get the last unit (PRD RES-5).
 */
export async function reserveItem(code: string, itemId: string): Promise<Result> {
  const u = await getUser();
  if (!u) return { ok: false, error: "signin" };
  if (!rateLimit(`reserve:${u.id}`, 30, 60_000)) return { ok: false, error: "rateLimited" };

  const list = getListByCode(code);
  if (!list) return { ok: false, error: "notFound" };
  if (list.ownerId === u.id) return { ok: false, error: "own" };
  if (list.status !== "active") return { ok: false, error: "closed" };
  if (!(await isUnlocked(list.id, list.passwordHash))) return { ok: false, error: "locked" };

  const result = db.transaction((tx): Result => {
    const item = tx
      .select({
        id: wishlistItem.id,
        quantity: wishlistItem.quantity,
        reserved: sql<number>`(select coalesce(sum(r.quantity), 0) from reservation r where r.item_id = "wishlist_item"."id")`,
      })
      .from(wishlistItem)
      .where(and(eq(wishlistItem.id, itemId), eq(wishlistItem.wishlistId, list.id)))
      .get();
    if (!item) return { ok: false, error: "notFound" };

    const mine = tx
      .select({ id: reservation.id })
      .from(reservation)
      .where(and(eq(reservation.itemId, itemId), eq(reservation.userId, u.id)))
      .get();
    if (mine) return { ok: false, error: "already" };
    if (item.reserved >= item.quantity) return { ok: false, error: "taken" };

    tx.insert(reservation).values({ id: newId(), itemId, userId: u.id, quantity: 1 }).run();

    // Optional auto-fulfil when everything is reserved (owner setting).
    const remaining = tx.get<{ n: number }>(
      sql`select count(*) as n from wishlist_item i where i.wishlist_id = ${list.id}
          and i.quantity > (select coalesce(sum(r.quantity), 0) from reservation r where r.item_id = i.id)`,
    );
    if (remaining?.n === 0) {
      tx.update(wishlist)
        .set({ status: "fulfilled" })
        .where(and(eq(wishlist.id, list.id), eq(wishlist.autoFulfil, true)))
        .run();
    }
    return { ok: true };
  });

  revalidatePath(`/l/${code}`);
  revalidatePath("/dashboard");
  return result;
}

export async function cancelReservation(code: string, itemId: string): Promise<Result> {
  const u = await getUser();
  if (!u) return { ok: false, error: "signin" };
  const list = getListByCode(code);
  if (!list) return { ok: false, error: "notFound" };
  if (list.status !== "active") return { ok: false, error: "closed" };

  db.delete(reservation)
    .where(and(eq(reservation.itemId, itemId), eq(reservation.userId, u.id)))
    .run();
  revalidatePath(`/l/${code}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
