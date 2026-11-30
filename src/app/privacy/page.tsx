import type { Metadata } from "next";
import { LegalPage } from "@/components/layout/legal-page";
import { PrivacyContent } from "@/content/legal";
import { getDictionary } from "@/i18n";
import { getLocale, getSite } from "@/lib/request-context";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.legal.privacyTitle };
}

export default async function Page() {
  const [site, locale] = await Promise.all([getSite(), getLocale()]);
  const t = getDictionary(locale);
  return (
    <LegalPage title={t.legal.privacyTitle} t={t}>
      <PrivacyContent site={site} locale={locale} />
    </LegalPage>
  );
}
