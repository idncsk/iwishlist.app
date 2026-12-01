import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { reservation, user, wishlist, wishlistItem } from "@/db/schema";
import { expireLists } from "./queries";

/** Public view of a list by share code. Never includes who reserved what (PRD RES-3). */
export function getListByCode(code: string) {
  expireLists();
  return (
    db
      .select({
        id: wishlist.id,
        ownerId: wishlist.ownerId,
        ownerName: user.name,
        shareCode: wishlist.shareCode,
        name: wishlist.name,
        description: wishlist.description,
        occasion: wishlist.occasion,
        eventDate: wishlist.eventDate,
        status: wishlist.status,
        accessLevel: wishlist.accessLevel,
        passwordHash: wishlist.passwordHash,
        spoilerProtection: wishlist.spoilerProtection,
        siteId: wishlist.siteId,
        updatedAt: wishlist.updatedAt,
      })
      .from(wishlist)
      .innerJoin(user, eq(user.id, wishlist.ownerId))
      .where(eq(wishlist.shareCode, code))
      .get() ?? null
  );
}

export type PublicList = NonNullable<ReturnType<typeof getListByCode>>;

/** Items with total reserved quantity and the viewer's own reserved quantity. */
export function getPublicItems(listId: string, viewerId: string | null) {
  return db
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
      mine: viewerId
        ? sql<number>`(select coalesce(sum(r.quantity), 0) from reservation r where r.item_id = "wishlist_item"."id" and r.user_id = ${viewerId})`
        : sql<number>`0`,
    })
    .from(wishlistItem)
    .where(eq(wishlistItem.wishlistId, listId))
    .orderBy(asc(wishlistItem.position))
    .all();
}

export type PublicItem = ReturnType<typeof getPublicItems>[number];

/** Items the user has reserved on other people's lists (PRD DASH-5). */
export function getMyReservations(userId: string) {
  return db
    .select({
      itemId: wishlistItem.id,
      itemTitle: wishlistItem.title,
      quantity: reservation.quantity,
      listName: wishlist.name,
      shareCode: wishlist.shareCode,
      eventDate: wishlist.eventDate,
      status: wishlist.status,
      ownerName: user.name,
    })
    .from(reservation)
    .innerJoin(wishlistItem, eq(wishlistItem.id, reservation.itemId))
    .innerJoin(wishlist, eq(wishlist.id, wishlistItem.wishlistId))
    .innerJoin(user, eq(user.id, wishlist.ownerId))
    .where(and(eq(reservation.userId, userId)))
    .orderBy(asc(wishlist.eventDate), asc(wishlist.name))
    .all();
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}
