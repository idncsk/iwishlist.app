'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Plus, Gift, Calendar, Users, Settings, LogOut } from 'lucide-react'
import Link from 'next/link'
import { useTranslations, useLocale } from '@/i18n/context'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface Wishlist {
  id: string
  name: string
  description?: string
  status: string
  shareUrl: string
  accessLevel: string
  expiresAt?: string
  createdAt: string
  _count: {
    items: number
  }
}

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [wishlists, setWishlists] = useState<Wishlist[]>([])
  const [loading, setLoading] = useState(true)
  const t = useTranslations()
  const locale = useLocale()

  useEffect(() => {
    if (status === 'loading') return

    if (status === 'unauthenticated') {
      router.push(`/${locale}/auth/signin`)
      return
    }

    // Fetch user's wishlists
    const fetchWishlists = async () => {
      try {
        const response = await fetch('/api/wishlists')
        if (response.ok) {
          const data = await response.json()
          setWishlists(data.wishlists || [])
        }
      } catch (error) {
        console.error('Error fetching wishlists:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchWishlists()
  }, [status, router, locale])

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
          <p className="text-muted-foreground">{t.common.loading}</p>
        </div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return null
  }

  const activeWishlists = wishlists.filter(w => w.status === 'active')
  const fulfilledWishlists = wishlists.filter(w => w.status === 'fulfilled')
  const canceledWishlists = wishlists.filter(w => w.status === 'canceled')

  const totalItems = wishlists.reduce((sum, w) => sum + w._count.items, 0)

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Gift className="h-8 w-8 text-primary mr-3" />
              <h1 className="text-xl font-semibold text-foreground">
                darujmi.sk
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <ThemeToggle />
              <LanguageSwitcher />
              <span className="text-sm text-muted-foreground">
                {t.dashboard.welcome}, {session?.user?.name || session?.user?.email}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/${locale}/auth/signout`)}
              >
                <LogOut className="h-4 w-4 mr-1" />
                {t.auth.signOut}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Gift className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">{t.dashboard.stats.activeLists}</p>
                  <p className="text-2xl font-semibold text-foreground">{activeWishlists.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Calendar className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">{t.dashboard.stats.totalItems}</p>
                  <p className="text-2xl font-semibold text-foreground">{totalItems}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Users className="h-8 w-8 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">{t.dashboard.stats.fulfilled}</p>
                  <p className="text-2xl font-semibold text-foreground">{fulfilledWishlists.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Settings className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">{t.dashboard.stats.totalLists}</p>
                  <p className="text-2xl font-semibold text-foreground">{wishlists.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Wishlists */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-foreground">{t.dashboard.sections.activeWishlists}</h2>
            <Button onClick={() => router.push(`/${locale}/wishlists/new`)}>
              <Plus className="h-4 w-4 mr-2" />
              {t.dashboard.actions.createWishlist}
            </Button>
          </div>

          {activeWishlists.length === 0 ? (
            <Card className="p-12 text-center">
              <CardContent>
                <Gift className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <CardTitle className="text-lg mb-2">{t.dashboard.empty.title}</CardTitle>
                <CardDescription className="mb-6 max-w-sm mx-auto">
                  {t.dashboard.empty.description}
                </CardDescription>
                <Button onClick={() => router.push(`/${locale}/wishlists/new`)}>
                  <Plus className="h-4 w-4 mr-2" />
                  {t.dashboard.actions.createFirstWishlist}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeWishlists.map((wishlist) => (
                <Card key={wishlist.id} className="hover:shadow-md transition-shadow cursor-pointer">
                  <Link href={`/${locale}/wishlists/${wishlist.id}`}>
                    <CardHeader>
                      <CardTitle className="text-lg">{wishlist.name}</CardTitle>
                      {wishlist.description && (
                        <CardDescription className="line-clamp-2">{wishlist.description}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                        <span>{wishlist._count.items} {wishlist._count.items === 1 ? t.wishlist.item : t.wishlist.items}</span>
                        <span className="capitalize">{t.wishlist.accessLevels[wishlist.accessLevel as keyof typeof t.wishlist.accessLevels] || wishlist.accessLevel}</span>
                      </div>

                      {wishlist.expiresAt && (
                        <div className="text-sm text-muted-foreground mb-4">
                          Expires: {new Date(wishlist.expiresAt).toLocaleDateString()}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Badge variant="default">Active</Badge>
                        {wishlist.accessLevel === 'private' && (
                          <Badge variant="destructive">Private</Badge>
                        )}
                        {wishlist.accessLevel === 'protected' && (
                          <Badge variant="secondary">Protected</Badge>
                        )}
                      </div>
                    </CardContent>
                  </Link>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Other Lists */}
        {(fulfilledWishlists.length > 0 || canceledWishlists.length > 0) && (
          <div className="space-y-8">
            {fulfilledWishlists.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-foreground mb-4">Fulfilled Wishlists</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {fulfilledWishlists.map((wishlist) => (
                    <Card key={wishlist.id} className="opacity-75">
                      <CardHeader>
                        <CardTitle className="text-lg text-muted-foreground">{wishlist.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{wishlist._count.items} items</span>
                          <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-100">
                            Fulfilled
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {canceledWishlists.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-foreground mb-4">Canceled Wishlists</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {canceledWishlists.map((wishlist) => (
                    <Card key={wishlist.id} className="opacity-50">
                      <CardHeader>
                        <CardTitle className="text-lg text-muted-foreground">{wishlist.name}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">{wishlist._count.items} items</span>
                          <Badge variant="secondary">Canceled</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
