import { CalendarIcon, ChevronRightIcon, GiftIcon, LockIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fmt, getDictionary, type Dictionary } from "@/i18n";
import type { Locale } from "@/lib/sites";
import { firstName, getMyReservations } from "@/lib/lists/public";
import { getOwnerLists, type OwnerListSummary } from "@/lib/lists/queries";
import { getLocale } from "@/lib/request-context";
import { requireUser } from "@/lib/session";
import { OCCASION_ICONS, formatDate } from "@/lib/visuals";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.dashboard.title, robots: { index: false } };
}

export default async function DashboardPage() {
  const user = await requireUser("/dashboard");
  const locale = await getLocale();
  const t = getDictionary(locale);
  const lists = getOwnerLists(user.id);
  const mine = getMyReservations(user.id).filter((r) => r.status === "active");

  const active = lists.filter((l) => l.status === "active");
  const fulfilled = lists.filter((l) => l.status === "fulfilled");
  const canceled = lists.filter((l) => l.status === "canceled");

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-8 pb-28">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{t.dashboard.title}</h1>
        <Button asChild className="hidden sm:inline-flex">
          <Link href="/lists/new">
            <PlusIcon /> {t.dashboard.newList}
          </Link>
        </Button>
      </div>

      {lists.length === 0 ? (
        <EmptyState t={t} />
      ) : (
        <>
          {active.length > 0 && (
            <section className="grid gap-3">
              <h2 className="text-sm font-semibold text-muted-foreground">{t.dashboard.active}</h2>
              <ListSection lists={active} t={t} locale={locale} />
            </section>
          )}
          {fulfilled.length > 0 && (
            <Collapsible title={t.dashboard.fulfilled} count={fulfilled.length}>
              <ListSection lists={fulfilled} t={t} locale={locale} />
            </Collapsible>
          )}
          {canceled.length > 0 && (
            <Collapsible title={t.dashboard.canceled} count={canceled.length}>
              <ListSection lists={canceled} t={t} locale={locale} />
            </Collapsible>
          )}
        </>
      )}

      {mine.length > 0 && (
        <section className="flex flex-col gap-3" aria-labelledby="mine-title">
          <h2 id="mine-title" className="text-lg font-semibold">
            {t.list.myTitle}
          </h2>
          <ul className="divide-y rounded-xl border bg-card">
            {mine.map((r) => (
              <li key={r.itemId}>
                <Link
                  href={`/l/${r.shareCode}`}
                  className="flex items-center gap-3 p-4 transition hover:bg-muted/50"
                >
                  <GiftIcon className="size-4 shrink-0 text-emerald-600" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{r.itemTitle}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {firstName(r.ownerName)} · {r.listName}
                      {r.eventDate && ` · ${formatDate(r.eventDate, locale)}`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Round "+" button, fixed bottom-right on mobile (PRD DASH-2). */}
      <Link
        href="/lists/new"
        aria-label={t.dashboard.newList}
        className="fixed right-5 bottom-6 z-30 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:scale-105 focus-visible:ring-4 focus-visible:ring-ring/50 focus-visible:outline-none sm:hidden"
      >
        <PlusIcon className="size-6" />
      </Link>
    </main>
  );
}

function EmptyState({ t }: { t: Dictionary }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-14 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-muted">
        <GiftIcon className="size-7 text-muted-foreground" />
      </div>
      <h2 className="text-lg font-semibold">{t.dashboard.emptyTitle}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{t.dashboard.emptyBody}</p>
      <Button asChild size="lg">
        <Link href="/lists/new">
          <PlusIcon /> {t.dashboard.emptyCta}
        </Link>
      </Button>
    </div>
  );
}

function Collapsible({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-muted-foreground select-none hover:text-foreground">
        <span className="transition group-open:rotate-90">›</span>
        {title}
        <span className="rounded-sm bg-muted px-2 text-xs">{count}</span>
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function ListSection({ lists, t, locale }: { lists: OwnerListSummary[]; t: Dictionary; locale: Locale }) {
  if (lists.length === 0) return null;
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {lists.map((l) => {
        const Icon = l.occasion ? OCCASION_ICONS[l.occasion] : GiftIcon;
        const pct = l.total ? Math.round((l.reserved / l.total) * 100) : 0;
        return (
          <li key={l.id}>
            <Link
              href={`/lists/${l.id}`}
              className="grid grid-cols-[2.5rem_minmax(0,1fr)_1rem] items-center gap-x-3 gap-y-2 rounded-lg px-4 py-4 transition hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:grid-cols-[2.5rem_minmax(0,1fr)_9rem_1rem]"
            >
              <span className="flex size-10 items-center justify-center rounded-lg bg-muted">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="font-medium break-words">{l.name}</h3>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarIcon className="size-3.5" aria-hidden />
                  {l.eventDate ? formatDate(l.eventDate, locale) : t.dashboard.noDate}
                  {l.accessLevel !== "public" && <LockIcon className="size-3.5" aria-label={t.access[l.accessLevel]} />}
                  {l.status !== "active" && <Badge variant="secondary">{t.status[l.status]}</Badge>}
                </p>
              </div>
              <div className="col-start-2 row-start-2 grid gap-1.5 sm:col-start-3 sm:row-start-1">
                <span className="text-xs tabular-nums text-muted-foreground">
                  {l.total ? fmt(t.dashboard.reserved, { reserved: l.reserved, total: l.total }) : fmt(t.dashboard.items, { count: 0 })}
                </span>
                <div className="h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <ChevronRightIcon className="col-start-3 row-start-1 size-4 text-muted-foreground sm:col-start-4" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
