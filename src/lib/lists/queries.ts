import "server-only";
import { and, asc, desc, eq, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { wishlist, wishlistItem } from "@/db/schema";
import { today } from "./ids";

/**
 * Active lists whose event date has passed become fulfilled (PRD §3.5).
 * Cheap single UPDATE, run on read paths and by the daily job.
 */
export function expireLists() {
  db.update(wishlist)
    .set({ status: "fulfilled" })
    .where(and(eq(wishlist.status, "active"), isNotNull(wishlist.eventDate), lt(wishlist.eventDate, today())))
    .run();
}

// Subqueries use explicit aliases: Drizzle renders bare column names inside sql``.
const totalQty = sql<number>`(select coalesce(sum(i.quantity), 0) from wishlist_item i where i.wishlist_id = "wishlist"."id")`;
const reservedQty = sql<number>`(select coalesce(sum(min(r.quantity, i.quantity)), 0) from reservation r join wishlist_item i on i.id = r.item_id where i.wishlist_id = "wishlist"."id")`;

export type OwnerListSummary = Awaited<ReturnType<typeof getOwnerLists>>[number];

export function getOwnerLists(ownerId: string) {
  expireLists();
  return db
    .select({
      id: wishlist.id,
      name: wishlist.name,
      occasion: wishlist.occasion,
      eventDate: wishlist.eventDate,
      status: wishlist.status,
      accessLevel: wishlist.accessLevel,
      shareCode: wishlist.shareCode,
      updatedAt: wishlist.updatedAt,
      total: totalQty,
      reserved: reservedQty,
    })
    .from(wishlist)
    .where(eq(wishlist.ownerId, ownerId))
    .orderBy(desc(wishlist.updatedAt))
    .all();
}

/** A list with its items, only if owned by `ownerId`. Includes per-item reserved quantity. */
export function getOwnedList(id: string, ownerId: string) {
  expireLists();
  const list = db
    .select()
    .from(wishlist)
    .where(and(eq(wishlist.id, id), eq(wishlist.ownerId, ownerId)))
    .get();
  if (!list) return null;

  const items = db
    .select({
      id: wishlistItem.id,
      title: wishlistItem.title,
      description: wishlistItem.description,
      link: wishlistItem.link,
      priority: wishlistItem.priority,
      type: wishlistItem.type,
      quantity: wishlistItem.quantity,
      position: wishlistItem.position,
      reserved: sql<number>`(select coalesce(sum(r.quantity), 0) from reservation r where r.item_id = "wishlist_item"."id")`,
    })
    .from(wishlistItem)
    .where(eq(wishlistItem.wishlistId, id))
    .orderBy(asc(wishlistItem.position))
    .all();

  return { list, items };
}

export type OwnedList = NonNullable<ReturnType<typeof getOwnedList>>;
