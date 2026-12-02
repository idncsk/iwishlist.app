"use client";
import { ThemeProvider } from "@/components/theme";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/i18n/client";
import type { Dictionary } from "@/i18n/en";
import type { Locale } from "@/lib/sites";
import type { SiteTheme } from "@/lib/themes";

export function Providers({
  t,
  locale,
  siteName,
  siteTheme,
  children,
}: {
  t: Dictionary;
  locale: Locale;
  siteName: string;
  siteTheme: SiteTheme;
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider siteTheme={siteTheme}>
      <I18nProvider value={{ t, locale, siteName }}>
        <TooltipProvider>
          {children}
          <Toaster position="top-center" richColors />
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
