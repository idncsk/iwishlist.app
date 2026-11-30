"use client";
import { ThemeProvider } from "@/components/theme";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { I18nProvider } from "@/i18n/client";
import type { Dictionary } from "@/i18n/en";
import type { Locale } from "@/lib/sites";

export function Providers({
  t,
  locale,
  siteName,
  children,
}: {
  t: Dictionary;
  locale: Locale;
  siteName: string;
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <I18nProvider value={{ t, locale, siteName }}>
        <TooltipProvider>
          {children}
          <Toaster position="top-center" richColors />
        </TooltipProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
