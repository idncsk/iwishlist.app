'use client'

import { useTranslations } from '@/i18n/context'

export function AppFooter() {
  const t = useTranslations()

  return (
    <footer className="border-t border-border/60 bg-background/80">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-1 px-4 py-8 text-center text-sm text-muted-foreground">
        <p>{t.home.footer.madeWith}</p>
        <p>{t.home.footer.copyright}</p>
      </div>
    </footer>
  )
}
