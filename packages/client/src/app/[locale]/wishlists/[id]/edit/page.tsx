'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { useLocale, useTranslations } from '@/i18n/context'
import { wishlistsAPI, type WishlistDetail, APIError } from '@/lib/api'
import { PageLoading } from '@/components/page-loading'
import { PageShell } from '@/components/page-shell'
import { WishlistForm, type WishlistFormInitial, type DraftItem } from '@/components/wishlist-form'
import { Button } from '@/components/ui/button'

export default function EditWishlistPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const params = useParams()
  const locale = useLocale()
  const t = useTranslations()
  const wishlistId = params.id as string

  const [initial, setInitial] = useState<WishlistFormInitial | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      const data: WishlistDetail = await wishlistsAPI.getWishlist(wishlistId)

      if (!user || data.userId !== user.id) {
        setError(t.wishlist.messages.notFound)
        return
      }

      setInitial({
        name: data.name,
        description: data.description ?? '',
        occasion: data.occasion ?? '',
        expiresAt: data.expiresAt ? new Date(data.expiresAt).toISOString().slice(0, 10) : '',
        accessLevel: data.accessLevel as WishlistFormInitial['accessLevel'],
        status: (['active', 'fulfilled', 'canceled'].includes(data.status)
          ? data.status
          : 'active') as WishlistFormInitial['status'],
        items: data.items.length
          ? data.items.map((item) => ({
              id: item.id,
              title: item.title,
              note: item.description ?? '',
              link: item.link ?? '',
              priority: item.priority ?? '',
              type: (item.type ?? '') as DraftItem['type'],
              isClaimed: item.isClaimed,
            }))
          : [{ id: `new-${Date.now()}`, title: '', note: '', link: '', priority: '', type: '', isNew: true }],
      })
    } catch (err) {
      setError(err instanceof APIError && err.status === 404 ? t.wishlist.messages.notFound : t.auth.somethingWentWrong)
    } finally {
      setLoading(false)
    }
  }, [t, user, wishlistId])

  useEffect(() => {
    if (authLoading) return
    if (!user) {
      router.push(`/${locale}/auth/signin`)
      return
    }
    load()
  }, [authLoading, user, router, locale, load])

  if (authLoading || loading) return <PageLoading />

  if (error) {
    return (
      <PageShell width="md" className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <p className="font-medium">{error}</p>
        <Button onClick={() => router.push(`/${locale}/dashboard`)}>{t.nav.dashboard}</Button>
      </PageShell>
    )
  }

  if (!initial) return null

  return (
    <WishlistForm
      wishlistId={wishlistId}
      initial={initial}
      onCancel={() => router.push(`/${locale}/wishlists/${wishlistId}`)}
    />
  )
}
