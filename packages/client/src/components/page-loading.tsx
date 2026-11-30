'use client'

import { useTranslations } from '@/i18n/context'

export function PageLoading() {
  const t = useTranslations()

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted-foreground">
      <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      <span className="text-sm">{t.common.loading}</span>
    </div>
  )
}
