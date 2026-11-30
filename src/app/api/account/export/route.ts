import { eq } from "drizzle-orm";
import { db } from "@/db";
import { account, user, wishlist, wishlistItem } from "@/db/schema";
import { getMyReservations } from "@/lib/lists/public";
import { getUser } from "@/lib/session";

/** GDPR data export (PRD AUTH-9): everything we store about the signed-in user. */
export async function GET() {
  const u = await getUser();
  if (!u) return new Response("Unauthorized", { status: 401 });

  const profile = db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      image: user.image,
      locale: user.locale,
      siteId: user.siteId,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.id, u.id))
    .get();
  const logins = db
    .select({ provider: account.providerId, createdAt: account.createdAt })
    .from(account)
    .where(eq(account.userId, u.id))
    .all();
  const lists = db.query.wishlist.findMany({
    where: eq(wishlist.ownerId, u.id),
    columns: { passwordHash: false, ownerId: false },
    with: { items: { orderBy: [wishlistItem.position], columns: { wishlistId: false } } },
  });
  // Own lists never include who reserved what, even in the export.
  const reservations = getMyReservations(u.id).map((r) => ({
    item: r.itemTitle,
    list: r.listName,
    listOwner: r.ownerName,
    eventDate: r.eventDate,
  }));

  const body = JSON.stringify(
    { exportedAt: new Date().toISOString(), profile, logins, lists: await lists, reservations },
    null,
    2,
  );
  return new Response(body, {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="wishlist-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
