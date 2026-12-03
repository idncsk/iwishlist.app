"use server";
import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { db } from "@/db";
import { LIST_STATUSES, wishlist, wishlistItem, type ListStatus } from "@/db/schema";
import { newId, newListId, newShareCode } from "@/lib/lists/ids";
import { deleteItem, insertItem, orderItems, saveItem } from "@/lib/lists/items";
import { notifyGivers, reservationRecipients } from "@/lib/notify";
import {
  LIMITS,
  itemInput,
  listInput,
  listSettingsInput,
  type ItemInput,
  type ListInput,
  type ListSettingsInput,
  type ParsedItem,
} from "@/lib/lists/validation";
import { getSite } from "@/lib/request-context";
import { getUser } from "@/lib/session";

export type ActionResult<T = object> = ({ ok: true } & T) | { ok: false; error: string; field?: string };

async function owner() {
  const u = await getUser();
  if (!u) throw new Error("UNAUTHORIZED");
  return u;
}

function ownedListId(id: string, ownerId: string) {
  return db
    .select({ id: wishlist.id, passwordHash: wishlist.passwordHash })
    .from(wishlist)
    .where(and(eq(wishlist.id, id), eq(wishlist.ownerId, ownerId)))
    .get();
}

function uniqueShareCode(): string {
  for (let i = 0; i < 5; i++) {
    const code = newShareCode();
    if (!db.select({ id: wishlist.id }).from(wishlist).where(eq(wishlist.shareCode, code)).get()) return code;
  }
  throw new Error("Could not allocate a share code");
}

function uniqueListId(): string {
  for (let i = 0; i < 5; i++) {
    const id = newListId();
    if (!db.select({ id: wishlist.id }).from(wishlist).where(eq(wishlist.id, id)).get()) return id;
  }
  throw new Error("Could not allocate a list id");
}

function parse<S extends z.ZodType>(schema: S, input: unknown) {
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: { ok: false as const, error: issue.message, field: issue.path.join(".") } };
  }
  return { data: parsed.data };
}

export async function createList(input: ListInput): Promise<ActionResult<{ id: string }>> {
  const u = await owner();
  const { data, error } = parse(listInput, input);
  if (error) return error;
  if (data.accessLevel !== "public" && !data.password) {
    return { ok: false, error: "passwordRequired", field: "password" };
  }

  const site = await getSite();
  const id = uniqueListId();
  const passwordHash = data.password ? await hashPassword(data.password) : null;

  db.transaction((tx) => {
    tx.insert(wishlist)
      .values({
        id,
        ownerId: u.id,
        shareCode: uniqueShareCode(),
        name: data.name,
        description: data.description,
        occasion: data.occasion,
        eventDate: data.eventDate,
        accessLevel: data.accessLevel,
        passwordHash: data.accessLevel === "public" ? null : passwordHash,
        spoilerProtection: data.spoilerProtection,
        autoFulfil: data.autoFulfil,
        siteId: site.id,
      })
      .run();
    if (data.items.length) {
      tx.insert(wishlistItem)
        .values(data.items.map(({ id: _ignored, ...it }, position) => ({ ...it, id: newId(), wishlistId: id, position })))
        .run();
    }
  });

  revalidatePath("/dashboard");
  return { ok: true, id };
}

/**
 * Saves the list's settings (name, date, access…). It never touches the
 * wishes: those are saved one by one (addItem, updateItem, removeItem,
 * reorderItems), so a stale or partial form can't delete any of them.
 *
 * Not called `updateList` on purpose: that action used to replace all wishes
 * with the ones it was sent. A page loaded before this change must fail
 * loudly when it saves, not have its wishes silently ignored here.
 */
export async function updateListSettings(id: string, input: ListSettingsInput): Promise<ActionResult<{ id: string }>> {
  const u = await owner();
  const existing = ownedListId(id, u.id);
  if (!existing) return { ok: false, error: "notFound" };

  const { data, error } = parse(listSettingsInput, input);
  if (error) return error;
  if (data.accessLevel !== "public" && !data.password && !existing.passwordHash) {
    return { ok: false, error: "passwordRequired", field: "password" };
  }

  const passwordHash =
    data.accessLevel === "public" ? null : data.password ? await hashPassword(data.password) : existing.passwordHash;

  db.update(wishlist)
    .set({
      name: data.name,
      description: data.description,
      occasion: data.occasion,
      eventDate: data.eventDate,
      accessLevel: data.accessLevel,
      passwordHash,
      spoilerProtection: data.spoilerProtection,
      autoFulfil: data.autoFulfil,
    })
    .where(and(eq(wishlist.id, id), eq(wishlist.ownerId, u.id)))
    .run();

  revalidateList(id);
  return { ok: true, id };
}

/* ------------------------------------------------------------------ */
/* Wishes: each change is saved on its own                             */
/* ------------------------------------------------------------------ */

export type SavedItem = ParsedItem & { id: string };

function revalidateList(id: string) {
  revalidatePath("/dashboard");
  revalidatePath(`/lists/${id}`);
  revalidatePath(`/lists/${id}/edit`);
}

/** Adds a wish at the top of the list. */
export async function addItem(listId: string, input: ItemInput): Promise<ActionResult<{ item: SavedItem }>> {
  const u = await owner();
  if (!ownedListId(listId, u.id)) return { ok: false, error: "notFound" };
  const { data, error } = parse(itemInput, input);
  if (error) return error;
  const { id: _ignored, ...item } = data;

  const created = insertItem(listId, item);
  if (!created) return { ok: false, error: "tooManyItems" };
  revalidateList(listId);
  return { ok: true, item: { ...item, id: created.id } };
}

/** Changes one wish. Its reservations stay. */
export async function updateItem(
  listId: string,
  itemId: string,
  input: ItemInput,
): Promise<ActionResult<{ item: SavedItem }>> {
  const u = await owner();
  if (!ownedListId(listId, u.id)) return { ok: false, error: "notFound" };
  const { data, error } = parse(itemInput, input);
  if (error) return error;
  const { id: _ignored, ...item } = data;

  if (!saveItem(listId, itemId, item)) return { ok: false, error: "itemGone" };
  revalidateList(listId);
  return { ok: true, item: { ...item, id: itemId } };
}

/** Removes one wish. Givers who reserved it get an email (PRD NOTIF-3). */
export async function removeItem(listId: string, itemId: string): Promise<ActionResult> {
  const u = await owner();
  if (!ownedListId(listId, u.id)) return { ok: false, error: "notFound" };
  const affected = reservationRecipients(listId, [itemId]); // before the delete
  // Already gone (removed in another tab) is the result the owner asked for.
  if (deleteItem(listId, itemId)) notifyGivers("removed", affected);
  revalidateList(listId);
  return { ok: true };
}

/** Saves the order of the wishes: `itemIds` from first to last. */
export async function reorderItems(listId: string, itemIds: string[]): Promise<ActionResult> {
  const u = await owner();
  if (!ownedListId(listId, u.id)) return { ok: false, error: "notFound" };
  if (!Array.isArray(itemIds) || itemIds.length > LIMITS.maxItems || itemIds.some((x) => typeof x !== "string")) {
    return { ok: false, error: "invalid" };
  }
  orderItems(listId, itemIds);
  revalidateList(listId);
  return { ok: true };
}

export async function setListStatus(id: string, status: ListStatus): Promise<ActionResult> {
  const u = await owner();
  if (!LIST_STATUSES.includes(status)) return { ok: false, error: "invalid" };
  if (!ownedListId(id, u.id)) return { ok: false, error: "notFound" };
  // Reopening a list whose date has passed would immediately expire again: clear the date.
  const extra = status === "active" ? { eventDate: null } : {};
  if (status === "canceled") notifyGivers("closed", reservationRecipients(id));
  db.update(wishlist)
    .set({ status, ...extra })
    .where(eq(wishlist.id, id))
    .run();
  revalidatePath("/dashboard");
  revalidatePath(`/lists/${id}`);
  return { ok: true };
}

export async function deleteList(id: string): Promise<ActionResult> {
  const u = await owner();
  if (!ownedListId(id, u.id)) return { ok: false, error: "notFound" };
  const affected = reservationRecipients(id);
  db.delete(wishlist)
    .where(and(eq(wishlist.id, id), eq(wishlist.ownerId, u.id)))
    .run();
  notifyGivers("closed", affected);
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function duplicateList(id: string): Promise<ActionResult<{ id: string }>> {
  const u = await owner();
  const src = db
    .select()
    .from(wishlist)
    .where(and(eq(wishlist.id, id), eq(wishlist.ownerId, u.id)))
    .get();
  if (!src) return { ok: false, error: "notFound" };
  const items = db.select().from(wishlistItem).where(eq(wishlistItem.wishlistId, id)).all();
  const copyId = uniqueListId();

  db.transaction((tx) => {
    tx.insert(wishlist)
      .values({
        ...src,
        id: copyId,
        shareCode: uniqueShareCode(),
        status: "active",
        eventDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .run();
    if (items.length) {
      tx.insert(wishlistItem)
        .values(items.map((it) => ({ ...it, id: newId(), wishlistId: copyId, createdAt: new Date(), updatedAt: new Date() })))
        .run();
    }
  });

  revalidatePath("/dashboard");
  return { ok: true, id: copyId };
}

/** Rotates the share code so the old link stops working (PRD SHARE-10). */
export async function rotateShareCode(id: string): Promise<ActionResult<{ shareCode: string }>> {
  const u = await owner();
  if (!ownedListId(id, u.id)) return { ok: false, error: "notFound" };
  const shareCode = uniqueShareCode();
  db.update(wishlist).set({ shareCode }).where(eq(wishlist.id, id)).run();
  revalidatePath(`/lists/${id}`);
  return { ok: true, shareCode };
}

