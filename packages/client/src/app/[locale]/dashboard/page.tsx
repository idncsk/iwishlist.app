'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { ChevronRight, Plus } from 'lucide-react'
import { useTranslations, useLocale } from '@/i18n/context'
import { useAuth } from '@/contexts/auth-context'
import { wishlistsAPI } from '@/lib/api'
import { PageShell } from '@/components/page-shell'
import { PageLoading } from '@/components/page-loading'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface Wishlist {
  id: string
  name: string
  description?: string
  status: string
  _count: {
    items: number
  }
}

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const t = useTranslations()
  const locale = useLocale()
  const [wishlists, setWishlists] = useState<Wishlist[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.push(`/${locale}/auth/signin`)
      return
    }

    wishlistsAPI
      .getWishlists()
      .then((data) => setWishlists(data.wishlists ?? []))
      .catch((error) => console.error('Failed to load wishlists', error))
      .finally(() => setLoading(false))
  }, [authLoading, user, router, locale])

  const totals = useMemo(() => {
    const items = wishlists.reduce((sum, w) => sum + w._count.items, 0)
    const activeCount = wishlists.filter((w) => w.status === 'active').length
    return { items, activeCount }
  }, [wishlists])

  if (authLoading || loading) return <PageLoading />
  if (!user) return null

  return (
    <PageShell className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {t.dashboard.welcome}, {user.name || user.email.split('@')[0]}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.dashboard.listHint}</p>
        </div>
        <Button onClick={() => router.push(`/${locale}/wishlists/new`)}>
          <Plus className="mr-2 size-4" />
          {t.dashboard.actions.createWishlist}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t.dashboard.stats.totalLists}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{wishlists.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t.dashboard.stats.totalItems}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{totals.items}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t.dashboard.stats.activeLists}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold">{totals.activeCount}</p>
          </CardContent>
        </Card>
      </div>

      {wishlists.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <p className="font-medium">{t.dashboard.empty.title}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t.dashboard.empty.description}</p>
            <Button onClick={() => router.push(`/${locale}/wishlists/new`)}>
              <Plus className="mr-2 size-4" />
              {t.dashboard.actions.createFirstWishlist}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {wishlists.map((wishlist) => (
            <Link
              key={wishlist.id}
              href={`/${locale}/wishlists/${wishlist.id}`}
              className="group flex items-center justify-between rounded-lg border border-border bg-card px-4 py-4 transition hover:border-primary/30 hover:shadow-sm"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{wishlist.name}</p>
                {wishlist.description && (
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">{wishlist.description}</p>
                )}
              </div>
              <div className="ml-4 flex items-center gap-2">
                <Badge variant="secondary" className="capitalize">
                  {wishlist.status}
                </Badge>
                <Badge variant="outline">
                  {wishlist._count.items} {wishlist._count.items === 1 ? t.wishlist.item : t.wishlist.items}
                </Badge>
                <ChevronRight className="size-4 text-muted-foreground opacity-0 transition group-hover:opacity-100" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </PageShell>
  )
}
