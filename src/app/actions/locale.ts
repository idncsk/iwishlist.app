"use server";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { user } from "@/db/schema";
import { LOCALE_COOKIE } from "@/lib/request-context";
import { getUser } from "@/lib/session";
import { isLocale } from "@/lib/sites";

/** Manual language switch: remembered in a cookie and on the user's profile. */
export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  const u = await getUser();
  if (u) db.update(user).set({ locale }).where(eq(user.id, u.id)).run();
}
