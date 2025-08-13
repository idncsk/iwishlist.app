import type { ReactNode } from "react"
import { getDictionary } from "@/i18n/get-dictionary"
import { I18nProvider } from "@/i18n/context"
import type { Locale } from "@/i18n/config"

interface LocaleLayoutProps {
  children: ReactNode
  params: Promise<{ locale: Locale }>
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleLayoutProps) {
  const { locale } = await params
  const dict = await getDictionary(locale)

  return (
    <I18nProvider locale={locale} dict={dict}>
      {children}
    </I18nProvider>
  )
}
