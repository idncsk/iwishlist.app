'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Plus, Gift, Calendar, Users, Settings, LogOut } from 'lucide-react'
import Link from 'next/link'
import { useTranslations, useLocale } from '@/i18n/context'
import { LanguageSwitcher } from '@/components/language-switcher'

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
  }, [status, router])

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
          <p className="text-gray-600">{t.common.loading}</p>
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Gift className="h-8 w-8 text-indigo-600 mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">
                darujmi.sk
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <LanguageSwitcher />
              <span className="text-sm text-gray-700">
                {t.dashboard.welcome}, {session?.user?.name || session?.user?.email}
              </span>
              <button
                onClick={() => router.push(`/${locale}/auth/signout`)}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <LogOut className="h-4 w-4 mr-1" />
                {t.auth.signOut}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Gift className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">{t.dashboard.stats.activeLists}</p>
                <p className="text-2xl font-semibold text-gray-900">{activeWishlists.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Calendar className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">{t.dashboard.stats.totalItems}</p>
                <p className="text-2xl font-semibold text-gray-900">{totalItems}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">{t.dashboard.stats.fulfilled}</p>
                <p className="text-2xl font-semibold text-gray-900">{fulfilledWishlists.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Settings className="h-8 w-8 text-gray-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">{t.dashboard.stats.totalLists}</p>
                <p className="text-2xl font-semibold text-gray-900">{wishlists.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Active Wishlists */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-gray-900">{t.dashboard.sections.activeWishlists}</h2>
            <button
              onClick={() => router.push(`/${locale}/wishlists/new`)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <Plus className="h-4 w-4 mr-2" />
              {t.dashboard.actions.createWishlist}
            </button>
          </div>

          {activeWishlists.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
              <Gift className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">{t.dashboard.empty.title}</h3>
              <p className="text-gray-500 mb-6 max-w-sm mx-auto">
                {t.dashboard.empty.description}
              </p>
              <button
                onClick={() => router.push(`/${locale}/wishlists/new`)}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                <Plus className="h-4 w-4 mr-2" />
                {t.dashboard.actions.createFirstWishlist}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeWishlists.map((wishlist) => (
                <div key={wishlist.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow cursor-pointer">
                  <Link href={`/${locale}/wishlists/${wishlist.id}`}>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">{wishlist.name}</h3>
                      {wishlist.description && (
                        <p className="text-gray-600 text-sm mb-4 line-clamp-2">{wishlist.description}</p>
                      )}

                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>{wishlist._count.items} {wishlist._count.items === 1 ? t.wishlist.item : t.wishlist.items}</span>
                        <span className="capitalize">{t.wishlist.accessLevels[wishlist.accessLevel as keyof typeof t.wishlist.accessLevels] || wishlist.accessLevel}</span>
                      </div>

                      {wishlist.expiresAt && (
                        <div className="mt-2 text-sm text-gray-500">
                          Expires: {new Date(wishlist.expiresAt).toLocaleDateString()}
                        </div>
                      )}

                      <div className="mt-4 flex space-x-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                        {wishlist.accessLevel === 'private' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            Private
                          </span>
                        )}
                        {wishlist.accessLevel === 'protected' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            Protected
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Other Lists */}
        {(fulfilledWishlists.length > 0 || canceledWishlists.length > 0) && (
          <div className="space-y-8">
            {fulfilledWishlists.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">Fulfilled Wishlists</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {fulfilledWishlists.map((wishlist) => (
                    <div key={wishlist.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 opacity-75">
                      <h3 className="text-lg font-medium text-gray-700 mb-2">{wishlist.name}</h3>
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>{wishlist._count.items} items</span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Fulfilled
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {canceledWishlists.length > 0 && (
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-4">Canceled Wishlists</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {canceledWishlists.map((wishlist) => (
                    <div key={wishlist.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 opacity-50">
                      <h3 className="text-lg font-medium text-gray-700 mb-2">{wishlist.name}</h3>
                      <div className="flex items-center justify-between text-sm text-gray-500">
                        <span>{wishlist._count.items} items</span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          Canceled
                        </span>
                      </div>
                    </div>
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
