import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/legal-page";
import { DataDeletionContent } from "@/content/legal";
import { fmt, getDictionary, type Dictionary } from "@/i18n";
import { getLocale, getSite } from "@/lib/request-context";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.legal.deletionTitle };
}

// Reads ?code from Meta's deletion status link; allowed to block.
export const instant = false;

async function deletionNotice(searchParams: PageProps<"/data-deletion">["searchParams"], t: Dictionary) {
  const code = (await searchParams).code;
  return typeof code === "string" && /^[a-f0-9]{16}$/.test(code) ? fmt(t.legal.deletionDone, { code }) : null;
}

export default async function Page({ searchParams }: PageProps<"/data-deletion">) {
  const [site, locale] = await Promise.all([getSite(), getLocale()]);
  const t = getDictionary(locale);
  return (
    <LegalPage title={t.legal.deletionTitle} t={t} notice={await deletionNotice(searchParams, t)}>
      <DataDeletionContent site={site} locale={locale} />
    </LegalPage>
  );
}
