import { CalendarIcon, InfoIcon, KeyRoundIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { LockedView } from "@/components/public/locked-view";
import { PublicItems } from "@/components/public/public-items";
import { Button } from "@/components/ui/button";
import { fmt, getDictionary } from "@/i18n";
import { enabledSocialProviders } from "@/lib/auth";
import { SHARE_CODE_RE } from "@/lib/lists/ids";
import { firstName, getListByCode, getPublicItems } from "@/lib/lists/public";
import { isUnlocked } from "@/lib/lists/unlock";
import { getLocale, isInAppBrowser } from "@/lib/request-context";
import { getUser } from "@/lib/session";
import { getSiteById } from "@/lib/sites";
import { formatDate } from "@/lib/visuals";

// Reads ?reserve and cookies on the server; allowed to block.
export const instant = false;

function load(code: string) {
  return SHARE_CODE_RE.test(code) ? getListByCode(code) : null;
}

/**
 * Open Graph / Twitter card (PRD SHARE-4/6). Protected lists show only name
 * and occasion; private lists a generic invitation. Never reservation state.
 */
export async function generateMetadata({ params }: PageProps<"/l/[code]">): Promise<Metadata> {
  const { code } = await params;
  await connection(); // DB read + date check: request time only
  const list = load(code);
  if (!list) return { title: "404", robots: { index: false } };

  const site = getSiteById(list.siteId);
  const t = getDictionary(site.locale);
  const owner = firstName(list.ownerName);
  const url = `${site.origin}/l/${list.shareCode}`;

  const isPrivate = list.accessLevel === "private";
  const title = isPrivate ? fmt(t.og.privateTitle, { name: owner }) : list.name;
  const occasion = list.occasion ? t.occasions[list.occasion] : null;
  const description = isPrivate
    ? t.og.privateDescription
    : [occasion, fmt(t.og.description, { name: owner })].filter(Boolean).join(" · ");

  return {
    // The preview image and canonical URL always use the list's own domain (SITE-5).
    metadataBase: new URL(site.origin),
    title,
    description,
    alternates: { canonical: url },
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      siteName: site.name,
      locale: ({ en: "en_US", sk: "sk_SK", de: "de_DE" } as const)[site.locale],
      // Version param busts Facebook's preview cache when the list changes.
      images: [{ url: `${url}/og?v=${list.updatedAt.getTime().toString(36)}`, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PublicListPage({ params, searchParams }: PageProps<"/l/[code]">) {
  const { code } = await params;
  const sp = await searchParams;
  await connection();
  const list = load(code);
  if (!list) notFound();

  const [viewer, locale, inApp] = await Promise.all([getUser(), getLocale(), isInAppBrowser()]);
  const t = getDictionary(locale);
  const isOwner = viewer?.id === list.ownerId;
  const unlocked = isOwner || (await isUnlocked(list.id, list.passwordHash));
  const owner = firstName(list.ownerName);

  if (list.accessLevel === "private" && !unlocked) {
    return (
      <main className="flex w-full flex-1 flex-col px-4">
        <LockedView code={list.shareCode} />
      </main>
    );
  }

  const hideReservations = isOwner && list.spoilerProtection;
  const items = getPublicItems(list.id, viewer?.id ?? null).map((it) => ({
    ...it,
    reserved: hideReservations ? null : it.reserved,
  }));
  const canReserve = list.status === "active" && !isOwner;
  const autoReserveId = typeof sp.reserve === "string" ? sp.reserve : null;

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-8">
      {isOwner && (
        <div className="flex flex-col gap-3 rounded-xl border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            {t.list.ownerBanner}
            {hideReservations && <span className="block text-muted-foreground">{t.list.ownerSpoiler}</span>}
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href={`/lists/${list.id}`}>{t.list.ownerManage}</Link>
          </Button>
        </div>
      )}

      <header className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">{fmt(t.list.byOwner, { name: owner })}</p>
        <h1 className="text-3xl font-semibold tracking-tight break-words">{list.name}</h1>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {list.occasion && <span>{t.occasions[list.occasion]}</span>}
          {list.eventDate && (
            <span className="flex items-center gap-1">
              <CalendarIcon className="size-3.5" aria-hidden /> {formatDate(list.eventDate, locale)}
            </span>
          )}
        </p>
        {list.description && <p className="mt-1 whitespace-pre-line">{list.description}</p>}
      </header>

      {list.status !== "active" && (
        <p className="flex items-start gap-2 rounded-xl bg-muted p-4 text-sm">
          <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t.list.closed[list.status]}
        </p>
      )}

      {canReserve && list.accessLevel === "protected" && !unlocked && (
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <KeyRoundIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {fmt(t.list.protectedNote, { name: owner })}
        </p>
      )}

      <PublicItems
        code={list.shareCode}
        ownerFirstName={owner}
        eventDate={list.eventDate}
        items={items}
        canReserve={canReserve}
        signedIn={!!viewer}
        needsUnlock={!unlocked}
        providers={enabledSocialProviders}
        inAppBrowser={inApp}
        autoReserveId={canReserve ? autoReserveId : null}
      />
    </main>
  );
}
