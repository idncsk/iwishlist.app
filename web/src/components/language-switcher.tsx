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
      {i18n.locales.map((locale) => (
        <Button
          key={locale}
          onClick={() => switchLanguage(locale)}
          variant={currentLocale === locale ? 'default' : 'ghost'}
          size="sm"
          className="text-xs font-medium"
        >
          {locale.toUpperCase()}
        </Button>
      ))}
    </div>
  )
}
