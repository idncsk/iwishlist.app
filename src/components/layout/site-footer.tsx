import Link from "next/link";
import { getDictionary } from "@/i18n";
import { getLocale, getSite } from "@/lib/request-context";

export async function SiteFooter() {
  const [site, locale] = await Promise.all([getSite(), getLocale()]);
  const t = getDictionary(locale);
  return (
    <footer className="snowdrift border-t">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          {site.name} · {t.footer.tagline}
        </p>
        <nav className="flex gap-4">
          <Link href="/privacy" className="hover:text-foreground">
            {t.footer.privacy}
          </Link>
          <Link href="/terms" className="hover:text-foreground">
            {t.footer.terms}
          </Link>
          <Link href="/data-deletion" className="hover:text-foreground">
            {t.footer.dataDeletion}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
