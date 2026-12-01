import { connection } from "next/server";
import { fmt, getDictionary } from "@/i18n";
import { SHARE_CODE_RE } from "@/lib/lists/ids";
import { firstName, getListByCode, getPublicItems } from "@/lib/lists/public";
import { renderListCard } from "@/lib/og";
import { getDefaultSite, getSiteById } from "@/lib/sites";
import { formatDate } from "@/lib/visuals";

/**
 * Dynamic share image at /l/{code}/og; privacy rules as in the page metadata
 * (PRD SHARE-5/6). An explicit route (not opengraph-image) so the page can
 * reference it with the list's own domain.
 */
export async function GET(_req: Request, { params }: RouteContext<"/l/[code]/og">) {
  const { code } = await params;
  await connection();
  const list = SHARE_CODE_RE.test(code) ? getListByCode(code) : null;

  if (!list) {
    const site = getDefaultSite();
    const t = getDictionary(site.locale);
    return renderListCard({ siteName: site.name, eyebrow: "", title: t.meta.tagline });
  }

  const site = getSiteById(list.siteId);
  const t = getDictionary(site.locale);
  const owner = firstName(list.ownerName);

  if (list.accessLevel === "private") {
    return renderListCard({
      siteName: site.name,
      eyebrow: site.name,
      title: fmt(t.og.privateTitle, { name: owner }),
      footer: t.og.privateDescription,
    });
  }

  const occasion = list.occasion ? t.occasions[list.occasion] : null;
  const date = list.eventDate ? formatDate(list.eventDate, site.locale) : null;
  const items = list.accessLevel === "public" ? getPublicItems(list.id, null) : [];

  return renderListCard({
    siteName: site.name,
    eyebrow: fmt(t.list.byOwner, { name: owner }),
    title: list.name,
    subtitle: [occasion, date].filter(Boolean).join(" · ") || null,
    footer: items.length ? fmt(t.og.items, { count: items.length }) : null,
    items: items.map((i) => i.title),
  });
}
