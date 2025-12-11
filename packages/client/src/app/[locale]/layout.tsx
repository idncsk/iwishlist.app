import type { ReactNode } from "react"
import { getDictionary } from "@/i18n/get-dictionary"
import { I18nProvider } from "@/i18n/context"
import { normalizeLocale } from "@/i18n/locale"
import { Snowfall } from "@/components/snowfall"
import { FooterScenery } from "@/components/footer-scenery"
import { AppNavbar } from "@/components/app-navbar"

interface LocaleLayoutProps {
  children: ReactNode
  params: Promise<{ locale: string }>
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const resolved = await params
  const locale = normalizeLocale(resolved.locale)
  const dict = await getDictionary(locale)

  return (
    <I18nProvider locale={locale} dict={dict}>
      <Snowfall />
      <div className="relative z-10 min-h-screen pb-48">
        <AppNavbar />
        <div className="pt-6">{children}</div>
      </div>
      <FooterScenery />
    </I18nProvider>
  )
}
