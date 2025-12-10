'use client'

import { usePathname, useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { i18n } from '@/i18n/config'

export function LanguageSwitcher() {
  const pathname = usePathname()
  const router = useRouter()

  const currentLocale = pathname.split('/')[1]

  const switchLanguage = (locale: string) => {
    const newPathname = pathname.replace(`/${currentLocale}`, `/${locale}`)
    router.push(newPathname)
  }

  return (
    <div className="flex items-center space-x-2">
      {i18n.locales.map((locale) => {
        const isActive = currentLocale === locale
        return (
          <Button
            key={locale}
            onClick={() => switchLanguage(locale)}
            variant={isActive ? 'outline' : 'ghost'}
            size="sm"
            className="text-xs font-semibold"
            aria-pressed={isActive}
          >
            {locale}
          </Button>
        )
      })}
    </div>
  )
}
