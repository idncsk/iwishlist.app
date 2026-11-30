import { relations, sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch('subsec') * 1000)`)
    .$onUpdate(() => new Date()),
};

/* ------------------------------------------------------------------ */
/* Auth tables (Better Auth core schema + our additional user fields) */
/* ------------------------------------------------------------------ */

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  /** Preferred UI language; null = use the site's default. */
  locale: text("locale"),
  /** Site (domain) where the user signed up; drives email branding. */
  siteId: text("site_id"),
  ...timestamps,
});

export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    ...timestamps,
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/* ------------------------------------------------------------------ */
/* App tables                                                          */
/* ------------------------------------------------------------------ */

export const LIST_STATUSES = ["active", "fulfilled", "canceled"] as const;
export type ListStatus = (typeof LIST_STATUSES)[number];

export const ACCESS_LEVELS = ["public", "protected", "private"] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];

export const OCCASIONS = ["birthday", "nameday", "christmas", "wedding", "baby", "other"] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const PRIORITIES = ["must", "nice", "insist"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const ITEM_TYPES = ["book", "trip", "clothing", "electronics", "experience", "other"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const wishlist = sqliteTable(
  "wishlist",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    shareCode: text("share_code").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    occasion: text("occasion", { enum: OCCASIONS }),
    /** Event / expiry date as YYYY-MM-DD (date only, no timezone games). */
    eventDate: text("event_date"),
    status: text("status", { enum: LIST_STATUSES }).notNull().default("active"),
    accessLevel: text("access_level", { enum: ACCESS_LEVELS }).notNull().default("public"),
    passwordHash: text("password_hash"),
    spoilerProtection: integer("spoiler_protection", { mode: "boolean" }).notNull().default(true),
    autoFulfil: integer("auto_fulfil", { mode: "boolean" }).notNull().default(false),
    /** Site (domain) the list belongs to: share URLs, canonical URL, branding. */
    siteId: text("site_id").notNull(),
    ...timestamps,
  },
  (t) => [index("wishlist_owner_idx").on(t.ownerId)],
);

export const wishlistItem = sqliteTable(
  "wishlist_item",
  {
    id: text("id").primaryKey(),
    wishlistId: text("wishlist_id")
      .notNull()
      .references(() => wishlist.id, { onDelete: "cascade" }),
    position: integer("position").notNull().default(0),
    title: text("title").notNull(),
    description: text("description"),
    link: text("link"),
    priority: text("priority", { enum: PRIORITIES }),
    type: text("type", { enum: ITEM_TYPES }),
    quantity: integer("quantity").notNull().default(1),
    ...timestamps,
  },
  (t) => [index("item_wishlist_idx").on(t.wishlistId, t.position)],
);

export const reservation = sqliteTable(
  "reservation",
  {
    id: text("id").primaryKey(),
    itemId: text("item_id")
      .notNull()
      .references(() => wishlistItem.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    /** When the "event is coming up" reminder email was sent (PRD NOTIF-2). */
    remindedAt: integer("reminded_at", { mode: "timestamp_ms" }),
    createdAt: timestamps.createdAt,
  },
  (t) => [
    uniqueIndex("reservation_item_user_uq").on(t.itemId, t.userId),
    index("reservation_user_idx").on(t.userId),
  ],
);

/* Relations (for the relational query API) */

export const userRelations = relations(user, ({ many }) => ({
  wishlists: many(wishlist),
  reservations: many(reservation),
}));

export const wishlistRelations = relations(wishlist, ({ one, many }) => ({
  owner: one(user, { fields: [wishlist.ownerId], references: [user.id] }),
  items: many(wishlistItem),
}));

export const wishlistItemRelations = relations(wishlistItem, ({ one, many }) => ({
  wishlist: one(wishlist, { fields: [wishlistItem.wishlistId], references: [wishlist.id] }),
  reservations: many(reservation),
}));

export const reservationRelations = relations(reservation, ({ one }) => ({
  item: one(wishlistItem, { fields: [reservation.itemId], references: [wishlistItem.id] }),
  user: one(user, { fields: [reservation.userId], references: [user.id] }),
}));
