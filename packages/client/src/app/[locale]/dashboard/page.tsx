'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { LogOut, Plus, Sparkles } from 'lucide-react'
import { useTranslations, useLocale } from '@/i18n/context'
import { useAuth } from '@/contexts/auth-context'
import { wishlistsAPI } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/ui/theme-toggle'

// ===== Types =====
interface Wishlist {
  id: string
  name: string
  description?: string
  status: string
  _count: {
    items: number
  }
}

// ===== Component =====
export default function Dashboard() {
  const { user, loading: authLoading, signOut } = useAuth()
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

    const load = async () => {
      try {
        const data = await wishlistsAPI.getWishlists()
        setWishlists(data.wishlists ?? [])
      } catch (error) {
        console.error('Failed to load wishlists', error)
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [authLoading, user, router, locale])

  const totals = useMemo(() => {
    const items = wishlists.reduce((sum, wishlist) => sum + wishlist._count.items, 0)
    const activeCount = wishlists.filter((wishlist) => wishlist.status === 'active').length
    return { items, activeCount }
  }, [wishlists])

  if (authLoading || loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-muted-foreground">
        <div className="size-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span>{t.common.loading}</span>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen px-4 py-10">
      {/* Christmas decorations */}
      <div className="pointer-events-none fixed left-4 top-4 z-0 text-5xl opacity-15 animate-pulse" style={{ animationDuration: '3s' }}>
        🎄
      </div>
      <div className="pointer-events-none fixed right-4 top-4 z-0 text-4xl opacity-15 animate-pulse" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }}>
        🎁
      </div>

      <header className="mx-auto flex w-full max-w-5xl flex-col gap-4 rounded-3xl border border-border/60 bg-card/80 p-6 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.5em] text-muted-foreground flex items-center gap-2">
            <span className="inline-block text-base">🎅</span>
            iwishlist
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            {t.dashboard.welcome}, {user.name || user.email} 🎄
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="mr-2 size-4" />
            {t.auth.signOut}
          </Button>
          <Button size="sm" onClick={() => router.push(`/${locale}/wishlists/new`)} className="shadow-md">
            <Plus className="mr-2 size-4" />
            {t.dashboard.actions.createWishlist} 🎁
          </Button>
        </div>
      </header>

      <main className="mx-auto mt-10 w-full max-w-5xl space-y-8">
        <section className="grid gap-4 sm:grid-cols-3">
          <Card className="flex flex-col gap-1 rounded-2xl border-none bg-primary text-primary-foreground p-5 shadow-md hover:shadow-lg transition-shadow">
            <span className="text-xs uppercase tracking-[0.4em] opacity-80 flex items-center gap-2">
              🎁 Lists
            </span>
            <strong className="text-3xl">{wishlists.length}</strong>
          </Card>
          <Card className="flex flex-col gap-1 rounded-2xl border border-border/60 bg-card p-5 shadow-sm hover:shadow-md transition-shadow">
            <span className="text-xs uppercase tracking-[0.4em] text-muted-foreground flex items-center gap-2">
              ⭐ Items
            </span>
            <strong className="text-3xl text-foreground">{totals.items}</strong>
          </Card>
          <Card className="flex flex-col gap-1 rounded-2xl border border-border/60 bg-card p-5 shadow-sm hover:shadow-md transition-shadow">
            <span className="text-xs uppercase tracking-[0.4em] text-muted-foreground flex items-center gap-2">
              ✨ Active
            </span>
            <strong className="text-3xl text-foreground">{totals.activeCount}</strong>
          </Card>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="size-4 text-primary" />
            <span>{wishlists.length ? 'Tap a list to open it' : t.dashboard.empty.description}</span>
          </div>

          {wishlists.length === 0 ? (
            <Card className="rounded-2xl border-dashed border-muted bg-card/80 p-10 text-center">
              <p className="text-lg font-medium text-foreground">{t.dashboard.empty.title}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t.dashboard.empty.description}</p>
              <Button className="mt-6" onClick={() => router.push(`/${locale}/wishlists/new`)}>
                <Plus className="mr-2 size-4" />
                {t.dashboard.actions.createFirstWishlist}
              </Button>
            </Card>
          ) : (
            <div className="grid gap-4">
              {wishlists.map((wishlist) => (
                <Link
                  key={wishlist.id}
                  href={`/${locale}/wishlists/${wishlist.id}`}
                  className="group rounded-3xl border border-border/60 bg-card/80 p-5 transition hover:border-primary/40 hover:bg-card"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-lg font-semibold text-foreground">{wishlist.name}</p>
                      {wishlist.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{wishlist.description}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="capitalize">
                        {wishlist.status}
                      </Badge>
                      <Badge variant="outline">
                        {wishlist._count.items} {wishlist._count.items === 1 ? t.wishlist.item : t.wishlist.items}
                      </Badge>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
