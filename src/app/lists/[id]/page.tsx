import { CalendarIcon, PartyPopperIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemCard } from "@/components/lists/item-card";
import { OwnerActions } from "@/components/lists/owner-actions";
import { ShareCard } from "@/components/lists/share-card";
import { Badge } from "@/components/ui/badge";
import { OwnerWishDialog } from "@/components/lists/wish-editor";
import { LIMITS } from "@/lib/lists/validation";
import { fmt, getDictionary } from "@/i18n";
import { getOwnedList } from "@/lib/lists/queries";
import { getLocale } from "@/lib/request-context";
import { getUser, requireUser } from "@/lib/session";
import { getSiteById } from "@/lib/sites";
import { formatDate } from "@/lib/visuals";

// Reads ?created on the server; allowed to block.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/lists/[id]">): Promise<Metadata> {
  const { id } = await params;
  const user = await getUser();
  const name = user ? getOwnedList(id, user.id)?.list.name : undefined;
  return { title: name, robots: { index: false } };
}

export default async function OwnerListPage({ params, searchParams }: PageProps<"/lists/[id]">) {
  const { id } = await params;
  const created = (await searchParams).created === "1";
  const user = await requireUser(`/lists/${id}`);
  const data = getOwnedList(id, user.id);
  if (!data) notFound();
  const { list, items } = data;
  const locale = await getLocale();
  const t = getDictionary(locale);

  const site = getSiteById(list.siteId);
  const publicPath = `/l/${list.shareCode}`;
  const shareUrl = `${site.origin}${publicPath}`;
  const total = items.reduce((n, it) => n + it.quantity, 0);
  const reserved = items.reduce((n, it) => n + Math.min(it.reserved, it.quantity), 0);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-8">
      {created && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
          <PartyPopperIcon className="size-5 shrink-0" aria-hidden />
          {t.owner.created}
        </p>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight break-words">{list.name}</h1>
            {list.status !== "active" && <Badge variant="secondary">{t.status[list.status]}</Badge>}
          </div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            {list.occasion && <span>{t.occasions[list.occasion]}</span>}
            {list.eventDate && (
              <span className="flex items-center gap-1">
                <CalendarIcon className="size-3.5" aria-hidden /> {formatDate(list.eventDate, locale)}
              </span>
            )}
            <span>{t.access[list.accessLevel]}</span>
          </p>
          {list.description && <p className="mt-1 text-sm whitespace-pre-line">{list.description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {list.status === "active" && (
            <ShareCard
              listId={list.id}
              url={shareUrl}
              listName={list.name}
              occasionLabel={list.occasion ? t.occasions[list.occasion] : null}
              needsPassword={list.accessLevel !== "public"}
            />
          )}
          <OwnerActions id={list.id} status={list.status} publicPath={publicPath} />
        </div>
      </div>

      {list.status !== "active" && (
        <p className="rounded-xl bg-muted p-4 text-sm">{t.owner.statusBanner[list.status]}</p>
      )}

      <section className="flex flex-col gap-3" aria-labelledby="items-title">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 id="items-title" className="text-lg font-semibold">{t.editor.stepItems}</h2>
            <p className="text-sm text-muted-foreground">
              {items.length === 0
                ? t.editor.itemsEmpty
                : fmt(list.spoilerProtection ? t.owner.spoilerOn : t.owner.spoilerOff, { reserved, total })}
            </p>
          </div>
          {items.length < LIMITS.maxItems && <OwnerWishDialog listId={list.id} />}
        </div>
        <ul className="flex flex-col gap-2">
          {items.map((it) => {
            const full = !list.spoilerProtection && it.reserved >= it.quantity;
            const partial = !list.spoilerProtection && it.reserved > 0 && !full;
            return (
              <ItemCard
                key={it.id}
                item={it}
                t={t}
                reserved={full}
                status={full ? t.owner.reservedBadge : partial ? `${t.owner.reservedBadge}: ${it.reserved}/${it.quantity}` : undefined}
                action={<OwnerWishDialog listId={list.id} wish={{
                  id: it.id, key: it.id, title: it.title, type: it.type, link: it.link,
                  quantity: it.quantity, description: it.description, priority: it.priority,
                }} />}
              />
            );
          })}
        </ul>
      </section>
    </main>
  );
}
