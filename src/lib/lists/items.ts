import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { wishlist, wishlistItem } from "@/db/schema";
import { newId } from "./ids";
import { LIMITS, type ParsedItem } from "./validation";

/**
 * One wish at a time: the editor saves every change as it is made.
 * Each function changes only the wish it is given (reordering changes
 * positions only). Nothing here deletes wishes it was not asked to delete.
 * Callers check that the list belongs to the user.
 */

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type ItemData = Omit<ParsedItem, "id">;

/** Marks the list as changed: dashboard order and the share preview follow `updatedAt`. */
function touch(tx: Tx, listId: string) {
  tx.update(wishlist).set({ updatedAt: new Date() }).where(eq(wishlist.id, listId)).run();
}

/** Adds a wish at the top of the list. Returns null when the list is full. */
export function insertItem(listId: string, data: ItemData): { id: string } | null {
  return db.transaction((tx) => {
    const row = tx
      .select({ count: sql<number>`count(*)` })
      .from(wishlistItem)
      .where(eq(wishlistItem.wishlistId, listId))
      .get();
    if ((row?.count ?? 0) >= LIMITS.maxItems) return null;
    tx.update(wishlistItem)
      .set({ position: sql`${wishlistItem.position} + 1` })
      .where(eq(wishlistItem.wishlistId, listId))
      .run();
    const id = newId();
    tx.insert(wishlistItem).values({ ...data, id, wishlistId: listId, position: 0 }).run();
    touch(tx, listId);
    return { id };
  });
}

/** Changes one wish; its id and reservations stay. False when it is not on this list. */
export function saveItem(listId: string, itemId: string, data: ItemData): boolean {
  return db.transaction((tx) => {
    const res = tx
      .update(wishlistItem)
      .set(data)
      .where(and(eq(wishlistItem.id, itemId), eq(wishlistItem.wishlistId, listId)))
      .run();
    if (res.changes === 0) return false;
    touch(tx, listId);
    return true;
  });
}

/** Deletes one wish (its reservations go with it). False when it is not on this list. */
export function deleteItem(listId: string, itemId: string): boolean {
  return db.transaction((tx) => {
    const res = tx
      .delete(wishlistItem)
      .where(and(eq(wishlistItem.id, itemId), eq(wishlistItem.wishlistId, listId)))
      .run();
    if (res.changes === 0) return false;
    touch(tx, listId);
    return true;
  });
}

/**
 * Puts the wishes in the order of `ids`. Ids that are not on the list are
 * ignored, and wishes missing from `ids` (added in another tab, say) keep
 * their order after the listed ones: a stale order never drops a wish.
 */
export function orderItems(listId: string, ids: string[]): void {
  db.transaction((tx) => {
    const current = tx
      .select({ id: wishlistItem.id })
      .from(wishlistItem)
      .where(eq(wishlistItem.wishlistId, listId))
      .orderBy(asc(wishlistItem.position))
      .all()
      .map((r) => r.id);
    const onList = new Set(current);
    const head = [...new Set(ids)].filter((id) => onList.has(id));
    const listed = new Set(head);
    const order = [...head, ...current.filter((id) => !listed.has(id))];
    order.forEach((id, position) => {
      tx.update(wishlistItem)
        .set({ position })
        .where(and(eq(wishlistItem.id, id), eq(wishlistItem.wishlistId, listId)))
        .run();
    });
    touch(tx, listId);
  });
}
