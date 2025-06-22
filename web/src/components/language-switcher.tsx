'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useLocale } from '@/i18n/context'
import { i18n } from '@/i18n/config'
import { removeLocaleFromPathname } from '@/i18n/locale'

export function LanguageSwitcher() {
  const pathname = usePathname()
  const router = useRouter()
  const currentLocale = useLocale()

  const switchLocale = (newLocale: string) => {
    if (newLocale === currentLocale) return

    // Remove current locale from pathname
    const pathWithoutLocale = removeLocaleFromPathname(pathname)

    // Redirect to new locale
    router.push(`/${newLocale}${pathWithoutLocale}`)
  }

  return (
    <div className="flex items-center space-x-2">
      {i18n.locales.map((locale) => (
        <button
          key={locale}
          onClick={() => switchLocale(locale)}
          className={`px-2 py-1 text-sm rounded ${
            locale === currentLocale
              ? 'bg-indigo-600 text-white'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
          }`}
        >
          {locale.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
