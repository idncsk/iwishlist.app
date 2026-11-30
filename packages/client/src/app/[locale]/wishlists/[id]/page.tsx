'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Copy, ExternalLink, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/auth-context'
import { useLocale, useTranslations } from '@/i18n/context'
import { wishlistsAPI, type WishlistDetail, APIError } from '@/lib/api'
import { PageShell } from '@/components/page-shell'
import { PageLoading } from '@/components/page-loading'
import { ShareCard } from '@/components/share-card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getItemTypeConfig } from '@/lib/item-types'
import { cn } from '@/lib/utils'

export default function WishlistPage() {
  const router = useRouter()
  const params = useParams()
  const t = useTranslations()
  const locale = useLocale()
  const { user, isAuthenticated } = useAuth()
  const wishlistId = params.id as string

  const [wishlist, setWishlist] = useState<WishlistDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [claimingId, setClaimingId] = useState<string | null>(null)

  const loadWishlist = useCallback(async () => {
    try {
      const data = await wishlistsAPI.getWishlist(wishlistId)
      setWishlist(data)
      setError(null)
    } catch (err) {
      if (err instanceof APIError && err.status === 403) {
        setError(t.wishlist.messages.passwordRequired)
      } else if (err instanceof APIError && err.status === 404) {
        setError(t.wishlist.messages.notFound)
      } else {
        setError(t.auth.somethingWentWrong)
      }
    } finally {
      setLoading(false)
    }
  }, [t, wishlistId])

  useEffect(() => {
    if (wishlistId) loadWishlist()
  }, [wishlistId, loadWishlist])

  const shareLink = useMemo(() => {
    if (!wishlist || typeof window === 'undefined') return ''
    return `${window.location.origin}/list/${wishlist.shareUrl}`
  }, [wishlist])

  const totals = useMemo(() => {
    if (!wishlist) return { available: 0, claimed: 0 }
    const available = wishlist.items.filter((item) => !item.isClaimed).length
    return { available, claimed: wishlist.items.length - available }
  }, [wishlist])

  const isOwner = Boolean(user && wishlist && user.id === wishlist.userId)
  const isExpired = wishlist?.status === 'expired' || wishlist?.status === 'fulfilled'

  const copyLink = async () => {
    if (!shareLink) return
    try {
      await navigator.clipboard.writeText(shareLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t.auth.somethingWentWrong)
    }
  }

  const handleClaim = async (itemId: string) => {
    if (!isAuthenticated) {
      router.push(`/${locale}/auth/signin`)
      return
    }

    setClaimingId(itemId)
    try {
      await wishlistsAPI.claimItem(wishlistId, itemId)
      toast.success(t.wishlist.messages.itemClaimed)
      await loadWishlist()
    } catch (err) {
      toast.error(err instanceof APIError ? err.message : t.auth.somethingWentWrong)
    } finally {
      setClaimingId(null)
    }
  }

  const statusLabel =
    wishlist && (t.wishlist.statuses as Record<string, string>)[wishlist.status]
      ? (t.wishlist.statuses as Record<string, string>)[wishlist.status]
      : wishlist?.status

  if (loading) return <PageLoading />

  if (error) {
    return (
      <PageShell width="md" className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        {error.includes('heslo') || error.includes('password') ? (
          <Lock className="size-10 text-muted-foreground" />
        ) : null}
        <p className="text-lg font-medium">{error}</p>
        <Button onClick={() => router.push(`/${locale}`)}>{t.nav.home}</Button>
      </PageShell>
    )
  }

  if (!wishlist) return null

  return (
    <PageShell className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="mr-2 size-4" />
          {t.common.back}
        </Button>
        <div className="flex gap-2">
          {isOwner && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/${locale}/wishlists/${wishlist.id}/edit`}>{t.common.edit}</Link>
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={copyLink} disabled={!shareLink}>
            <Copy className="mr-2 size-4" />
            {copied ? t.common.copied : t.common.copy}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader>
            <CardDescription>{wishlist.user.name || wishlist.user.email}</CardDescription>
            <CardTitle className="text-2xl">{wishlist.name}</CardTitle>
            {wishlist.description && <CardDescription className="text-base">{wishlist.description}</CardDescription>}
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Badge variant="secondary" className="capitalize">
              {statusLabel}
            </Badge>
            <Badge variant="outline">
              {wishlist.items.length} {wishlist.items.length === 1 ? t.wishlist.item : t.wishlist.items}
            </Badge>
            <Badge variant="outline">
              {totals.available} {t.wishlist.availableItems}
            </Badge>
            <p className="w-full text-sm text-muted-foreground">
              {t.wishlist.createdAt}: {new Date(wishlist.createdAt).toLocaleDateString()}
            </p>
          </CardContent>
        </Card>

        <ShareCard shareLink={shareLink} wishlistName={wishlist.name} />
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">{t.wishlist.items}</h2>

        {wishlist.items.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              {t.wishlist.noItems}
            </CardContent>
          </Card>
        ) : (
          wishlist.items.map((item) => {
            const typeConfig = getItemTypeConfig(item.type)
            return (
            <Card
              key={item.id}
              className={cn(item.isClaimed && 'opacity-60')}
            >
              <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className={cn('flex items-center gap-2 font-medium', item.isClaimed && 'line-through')}>
                    {typeConfig && (
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                        <typeConfig.icon className="size-3.5" />
                      </span>
                    )}
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                  )}
                  {item.link && (
                    <a
                      href={item.link}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        'mt-2 inline-flex items-center text-sm text-primary hover:underline',
                        item.isClaimed && 'pointer-events-none opacity-50',
                      )}
                    >
                      <ExternalLink className="mr-1 size-3" />
                      {t.wishlist.link}
                    </a>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {item.isClaimed ? (
                    <Badge variant="secondary">{t.wishlist.claimed}</Badge>
                  ) : isOwner ? (
                    <Badge variant="outline">{t.wishlist.unclaimed}</Badge>
                  ) : isExpired ? null : isAuthenticated ? (
                    <Button
                      size="sm"
                      disabled={claimingId === item.id}
                      onClick={() => handleClaim(item.id)}
                    >
                      {claimingId === item.id ? t.common.loading : t.wishlist.claimItem}
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" asChild>
                      <Link href={`/${locale}/auth/signin`}>{t.auth.signIn}</Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
            )
          })
        )}
      </section>
    </PageShell>
  )
}
