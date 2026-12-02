import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { connection } from "next/server";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Providers } from "@/components/providers";
import { WinterScene } from "@/components/decor/winter-scene";
import { Snowfall } from "@/components/decor/snowfall";
import { THEME_SCRIPT } from "@/components/theme";
import { resolveSiteTheme } from "@/lib/themes";
import { getDictionary } from "@/i18n";
import { getLocale, getSite } from "@/lib/request-context";
import "./globals.css";

// The root layout reads the request host (site branding) and locale,
// so it is allowed to block; inner pages stream behind Suspense as needed.
export const instant = false;

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const t = getDictionary(await getLocale());
  return {
    metadataBase: new URL(site.origin),
    title: { default: `${site.name} · ${t.meta.tagline}`, template: `%s · ${site.name}` },
    description: t.meta.description,
    applicationName: site.name,
    openGraph: { siteName: site.name, type: "website" },
    other: process.env.FACEBOOK_APP_ID ? { "fb:app_id": process.env.FACEBOOK_APP_ID } : {},
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [site, locale] = await Promise.all([getSite(), getLocale()]);
  await connection(); // seasonal theme depends on today's date: request time only
  const siteTheme = resolveSiteTheme(site.theme, new Date());
  return (
    <html
      lang={locale}
      data-site={site.id}
      data-theme={siteTheme}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Applies the saved theme before first paint (no flash). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Providers t={getDictionary(locale)} locale={locale} siteName={site.name} siteTheme={siteTheme}>
          {siteTheme === "christmas" && (
            <>
              <WinterScene />
              <Snowfall />
            </>
          )}
          {/* Content sits above the decorative background layer. */}
          <div className="relative z-10 flex min-h-full flex-1 flex-col">
            <SiteHeader />
            <div className="flex flex-1 flex-col">{children}</div>
            <SiteFooter />
          </div>
        </Providers>
      </body>
    </html>
  );
}
