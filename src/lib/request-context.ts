import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getSession } from "./session";
import { findSiteByHost, getDefaultSite, isLocale, type Locale, type Site } from "./sites";

export const LOCALE_COOKIE = "locale";

/**
 * The site for the current request. nginx forwards the original Host header;
 * proxy.ts has already redirected unknown hosts, so the fallback only matters
 * for internal calls such as health checks.
 */
export const getSite = cache(async (): Promise<Site> => {
  const h = await headers();
  return findSiteByHost(h.get("host")) ?? getDefaultSite();
});

/**
 * Locale precedence: manual switch (cookie) → signed-in user's saved
 * preference → the site's default language.
 */
export const getLocale = cache(async (): Promise<Locale> => {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  const userLocale = (await getSession())?.user.locale;
  if (isLocale(userLocale)) return userLocale;
  return (await getSite()).locale;
});

/** True when the request comes from Facebook's / Instagram's in-app browser. */
export const isInAppBrowser = cache(async (): Promise<boolean> => {
  const ua = (await headers()).get("user-agent") ?? "";
  return /FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(ua);
});
