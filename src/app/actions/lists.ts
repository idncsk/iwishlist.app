"use server";
import { hashPassword } from "better-auth/crypto";
import { and, eq, notInArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { LIST_STATUSES, wishlist, wishlistItem, type ListStatus } from "@/db/schema";
import { newId, newListId, newShareCode } from "@/lib/lists/ids";
import { notifyGivers, reservationRecipients } from "@/lib/notify";
import { listInput, type ListInput } from "@/lib/lists/validation";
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

function parse(input: ListInput) {
  const parsed = listInput.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: { ok: false as const, error: issue.message, field: issue.path.join(".") } };
  }
  return { data: parsed.data };
}

export async function createList(input: ListInput): Promise<ActionResult<{ id: string }>> {
  const u = await owner();
  const { data, error } = parse(input);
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

export async function updateList(id: string, input: ListInput): Promise<ActionResult<{ id: string }>> {
  const u = await owner();
  const existing = ownedListId(id, u.id);
  if (!existing) return { ok: false, error: "notFound" };

  const { data, error } = parse(input);
  if (error) return error;
  if (data.accessLevel !== "public" && !data.password && !existing.passwordHash) {
    return { ok: false, error: "passwordRequired", field: "password" };
  }

  const passwordHash =
    data.accessLevel === "public" ? null : data.password ? await hashPassword(data.password) : existing.passwordHash;

  // Givers of items that are about to be removed get an email (PRD NOTIF-3).
  const keepIds = new Set(data.items.map((it) => it.id).filter(Boolean));
  const removedIds = db
    .select({ id: wishlistItem.id })
    .from(wishlistItem)
    .where(eq(wishlistItem.wishlistId, id))
    .all()
    .map((r) => r.id)
    .filter((x) => !keepIds.has(x));
  const affected = reservationRecipients(id, removedIds);

  db.transaction((tx) => {
    tx.update(wishlist)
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
      .where(eq(wishlist.id, id))
      .run();

    // Items: keep ids of existing items (their reservations survive), insert
    // new ones, delete the ones that were removed (reservations cascade).
    const currentIds = new Set(
      tx.select({ id: wishlistItem.id }).from(wishlistItem).where(eq(wishlistItem.wishlistId, id)).all().map((r) => r.id),
    );
    const keptIds = data.items.map((it) => it.id).filter((x): x is string => !!x && currentIds.has(x));

    tx.delete(wishlistItem)
      .where(
        keptIds.length
          ? and(eq(wishlistItem.wishlistId, id), notInArray(wishlistItem.id, keptIds))
          : eq(wishlistItem.wishlistId, id),
      )
      .run();

    data.items.forEach(({ id: itemId, ...it }, position) => {
      if (itemId && currentIds.has(itemId)) {
        tx.update(wishlistItem)
          .set({ ...it, position })
          .where(and(eq(wishlistItem.id, itemId), eq(wishlistItem.wishlistId, id)))
          .run();
      } else {
        tx.insert(wishlistItem).values({ ...it, id: newId(), wishlistId: id, position }).run();
      }
    });
  });

  notifyGivers("removed", affected);
  revalidatePath("/dashboard");
  revalidatePath(`/lists/${id}`);
  return { ok: true, id };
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

