import type { ReactNode } from "react"
import { getDictionary } from "@/i18n/get-dictionary"
import { I18nProvider } from "@/i18n/context"
import { normalizeLocale } from "@/i18n/locale"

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
      {children}
    </I18nProvider>
  )
}
