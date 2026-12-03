import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { asc, eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// A throwaway database file: set before anything imports "@/db".
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "iwishlist-test-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;

const me = { id: "user-me" };
const session = { user: me as { id: string } | null };
vi.mock("@/lib/session", () => ({ getUser: async () => session.user }));
vi.mock("@/lib/request-context", () => ({ getSite: async () => ({ id: "iwishlist" }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
const notified: string[] = [];
vi.mock("@/lib/notify", async (original) => ({
  ...(await original<typeof import("@/lib/notify")>()),
  notifyGivers: (_kind: string, rs: { item: string }[]) => void notified.push(...rs.map((r) => r.item)),
}));

const { db } = await import("@/db");
const { runMigrations } = await import("@/db/migrate");
const { reservation, user, wishlist, wishlistItem } = await import("@/db/schema");
const { addItem, createList, removeItem, reorderItems, updateItem, updateListSettings } = await import("@/app/actions/lists");
const { LIMITS } = await import("@/lib/lists/validation");

runMigrations();
db.insert(user)
  .values([
    { id: "user-me", name: "Me", email: "me@example.com" },
    { id: "user-other", name: "Other", email: "other@example.com" },
  ])
  .run();

afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));
beforeEach(() => {
  session.user = me;
  notified.length = 0;
});

const titles = (listId: string) =>
  db
    .select({ title: wishlistItem.title })
    .from(wishlistItem)
    .where(eq(wishlistItem.wishlistId, listId))
    .orderBy(asc(wishlistItem.position))
    .all()
    .map((r) => r.title);

const ids = (listId: string) =>
  db
    .select({ id: wishlistItem.id })
    .from(wishlistItem)
    .where(eq(wishlistItem.wishlistId, listId))
    .orderBy(asc(wishlistItem.position))
    .all()
    .map((r) => r.id);

async function newList(...wishes: string[]) {
  const res = await createList({ name: "Birthday", items: wishes.map((title) => ({ title })) });
  if (!res.ok) throw new Error(res.error);
  return res.id;
}

describe("list settings", () => {
  it("saving settings never touches the wishes", async () => {
    const id = await newList("Book", "Socks", "Bike");
    const before = ids(id);

    // Even a stale form that still sends a (wrong, shorter) items array.
    const stale = { name: "Renamed", description: "hi", items: [{ title: "Only this" }] };
    expect(await updateListSettings(id, stale)).toMatchObject({ ok: true });

    expect(db.select().from(wishlist).where(eq(wishlist.id, id)).get()).toMatchObject({ name: "Renamed", description: "hi" });
    expect(titles(id)).toEqual(["Book", "Socks", "Bike"]);
    expect(ids(id)).toEqual(before);
  });

  it("keeps the password unless a new one is given", async () => {
    const res = await createList({ name: "Secret", accessLevel: "protected", password: "hunter2", items: [{ title: "x" }] });
    if (!res.ok) throw new Error(res.error);
    const hash = () => db.select().from(wishlist).where(eq(wishlist.id, res.id)).get()?.passwordHash;
    const first = hash();
    expect(first).toBeTruthy();
    expect(await updateListSettings(res.id, { name: "Secret", accessLevel: "protected" })).toMatchObject({ ok: true });
    expect(hash()).toBe(first);
  });
});

describe("wishes are saved one at a time", () => {
  it("adds a wish at the top and keeps the rest", async () => {
    const id = await newList("Book", "Socks");
    const res = await addItem(id, { title: "  Bike  ", link: "shop.sk/bike" });
    expect(res).toMatchObject({ ok: true, item: { title: "Bike", link: "https://shop.sk/bike", quantity: 1 } });
    expect(titles(id)).toEqual(["Bike", "Book", "Socks"]);
  });

  it("rejects an empty wish and a bad link without saving", async () => {
    const id = await newList("Book");
    expect(await addItem(id, { title: "  " })).toMatchObject({ ok: false, field: "title" });
    expect(await addItem(id, { title: "x", link: "javascript:alert(1)" })).toMatchObject({ ok: false, field: "link" });
    expect(titles(id)).toEqual(["Book"]);
  });

  it("stops at the item limit", async () => {
    const id = await newList(...Array.from({ length: LIMITS.maxItems }, (_, i) => `w${i}`));
    expect(await addItem(id, { title: "one too many" })).toEqual({ ok: false, error: "tooManyItems" });
    expect(titles(id)).toHaveLength(LIMITS.maxItems);
  });

  it("changes one wish and keeps its reservations", async () => {
    const id = await newList("Book", "Socks");
    const [book, socks] = ids(id);
    db.insert(reservation).values({ id: "r-keep", itemId: book, userId: "user-other" }).run();

    expect(await updateItem(id, book, { title: "Book, hardcover", quantity: 2 })).toMatchObject({ ok: true });
    expect(titles(id)).toEqual(["Book, hardcover", "Socks"]);
    expect(ids(id)).toEqual([book, socks]);
    expect(db.select().from(reservation).where(eq(reservation.id, "r-keep")).get()).toBeTruthy();
    expect(notified).toEqual([]);
  });

  it("removes only the wish it is asked to, and tells the giver", async () => {
    const id = await newList("Book", "Socks", "Bike");
    const [, socks] = ids(id);
    db.insert(reservation).values({ id: "r-gone", itemId: socks, userId: "user-other" }).run();

    expect(await removeItem(id, socks)).toEqual({ ok: true });
    expect(titles(id)).toEqual(["Book", "Bike"]);
    expect(notified).toEqual(["Socks"]);

    // Removing it again (second tab) is fine and changes nothing.
    expect(await removeItem(id, socks)).toEqual({ ok: true });
    expect(titles(id)).toEqual(["Book", "Bike"]);
    expect(notified).toEqual(["Socks"]);
  });

  it("reorders; a stale order never drops a wish", async () => {
    const id = await newList("A", "B", "C", "D");
    const [a, b, c, d] = ids(id);
    expect(await reorderItems(id, [d, c, b, a])).toEqual({ ok: true });
    expect(titles(id)).toEqual(["D", "C", "B", "A"]);

    // Missing ids keep their place after the listed ones; unknown and repeated ids are ignored.
    expect(await reorderItems(id, [a, "nope", a, c])).toEqual({ ok: true });
    expect(titles(id)).toEqual(["A", "C", "D", "B"]);
  });
});

describe("ownership", () => {
  it("nobody else can change a list or its wishes", async () => {
    const id = await newList("Book", "Socks");
    const [book] = ids(id);
    const mine = await newList("Mine");
    const [myItem] = ids(mine);

    session.user = { id: "user-other" };
    const denied = { ok: false, error: "notFound" };
    expect(await updateListSettings(id, { name: "Hacked" })).toEqual(denied);
    expect(await addItem(id, { title: "Hacked" })).toEqual(denied);
    expect(await updateItem(id, book, { title: "Hacked" })).toEqual(denied);
    expect(await removeItem(id, book)).toEqual(denied);
    expect(await reorderItems(id, [book])).toEqual(denied);

    session.user = me;
    // An item id from another list is not reachable through this one either.
    expect(await updateItem(id, myItem, { title: "Wrong list" })).toEqual({ ok: false, error: "itemGone" });
    await removeItem(id, myItem);
    await reorderItems(id, [myItem, book]);
    expect(titles(id)).toEqual(["Book", "Socks"]);
    expect(titles(mine)).toEqual(["Mine"]);
    expect(db.select().from(wishlist).where(eq(wishlist.id, id)).get()?.name).toBe("Birthday");
  });

  it("signed-out calls are refused", async () => {
    const id = await newList("Book");
    session.user = null;
    await expect(addItem(id, { title: "x" })).rejects.toThrow("UNAUTHORIZED");
    await expect(removeItem(id, ids(id)[0])).rejects.toThrow("UNAUTHORIZED");
    expect(titles(id)).toEqual(["Book"]);
  });
});
