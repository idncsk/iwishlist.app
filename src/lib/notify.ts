import "server-only";
import { and, eq, gte, inArray, isNull, lte } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { db } from "@/db";
import { reservation, user, wishlist, wishlistItem } from "@/db/schema";
import { fmt, getDictionary } from "@/i18n";
import { today } from "./lists/ids";
import { firstName } from "./lists/public";
import { sendMail, simpleHtml } from "./mail";
import { getSiteById, isLocale } from "./sites";
import { formatDate } from "./visuals";

const giver = alias(user, "giver");
const owner = alias(user, "owner");

const recipientFields = {
  reservationId: reservation.id,
  email: giver.email,
  locale: giver.locale,
  item: wishlistItem.title,
  list: wishlist.name,
  shareCode: wishlist.shareCode,
  siteId: wishlist.siteId,
  occasion: wishlist.occasion,
  eventDate: wishlist.eventDate,
  ownerName: owner.name,
};

type Recipient = {
  email: string;
  locale: string | null;
  item: string;
  list: string;
  shareCode: string;
  siteId: string;
  occasion: string | null;
  eventDate: string | null;
  ownerName: string;
};

function baseQuery() {
  return db
    .select(recipientFields)
    .from(reservation)
    .innerJoin(giver, eq(giver.id, reservation.userId))
    .innerJoin(wishlistItem, eq(wishlistItem.id, reservation.itemId))
    .innerJoin(wishlist, eq(wishlist.id, wishlistItem.wishlistId))
    .innerJoin(owner, eq(owner.id, wishlist.ownerId));
}

/** Givers holding reservations on a list (optionally only for some items). Call BEFORE deleting. */
export function reservationRecipients(listId: string, itemIds?: string[]): Recipient[] {
  if (itemIds && itemIds.length === 0) return [];
  return baseQuery()
    .where(itemIds ? and(eq(wishlist.id, listId), inArray(wishlistItem.id, itemIds)) : eq(wishlist.id, listId))
    .all();
}

/** Occasion name used mid-sentence: lowercase, except German nouns stay capitalised. */
function occasionInSentence(name: string, locale: string) {
  return locale === "de" ? name : name.toLowerCase();
}

async function send(kind: "removed" | "closed" | "reminder", r: Recipient) {
  const site = getSiteById(r.siteId);
  const locale = isLocale(r.locale) ? r.locale : site.locale;
  const t = getDictionary(locale);
  const e = t.email[kind];
  const vars = {
    name: firstName(r.ownerName),
    item: r.item,
    list: r.list,
    occasion: r.occasion ? occasionInSentence(t.occasions[r.occasion as keyof typeof t.occasions], locale) : t.email.occasionFallback,
    date: r.eventDate ? formatDate(r.eventDate, locale) : "",
  };
  const url = `${site.origin}/l/${r.shareCode}`;
  const body = fmt(e.body, vars);
  await sendMail({
    site,
    to: r.email,
    subject: fmt(e.subject, vars),
    text: `${body}\n\n${url}\n\n${e.footer}`,
    html: simpleHtml({ heading: fmt(e.heading, vars), body, cta: e.cta, url, footer: e.footer }),
  });
}

/** Fire-and-forget: tell givers their reserved gift/list is gone (PRD NOTIF-3). */
export function notifyGivers(kind: "removed" | "closed", recipients: Recipient[]) {
  for (const r of recipients) {
    send(kind, r).catch((err) => console.error(`[notify] ${kind} mail failed`, err));
  }
}

const REMINDER_DAYS = Number(process.env.REMINDER_DAYS ?? 14);

function addDays(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Reminder N days before the event, sent once per reservation (PRD NOTIF-2). */
export async function sendReminders() {
  const from = today();
  const due = baseQuery()
    .where(
      and(
        eq(wishlist.status, "active"),
        isNull(reservation.remindedAt),
        gte(wishlist.eventDate, from),
        lte(wishlist.eventDate, addDays(from, REMINDER_DAYS)),
      ),
    )
    .all();

  for (const r of due) {
    // Mark first so a crash or restart never sends duplicates.
    db.update(reservation).set({ remindedAt: new Date() }).where(eq(reservation.id, r.reservationId)).run();
    await send("reminder", r).catch((err) => console.error("[notify] reminder mail failed", err));
  }
  return due.length;
}
