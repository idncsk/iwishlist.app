'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Copy, ExternalLink, Facebook, Mail, MessageCircle, Twitter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useTranslations } from '@/i18n/context'
import { cn } from '@/lib/utils'

interface WishlistItem {
  id: string
  title: string
  description?: string
  link?: string
  isClaimed: boolean
}

interface Wishlist {
  id: string
  name: string
  description?: string
  shareUrl: string
  status: string
  createdAt: string
  items: WishlistItem[]
  user: {
    name?: string
    email: string
  }
}

export default function WishlistPage() {
  const router = useRouter()
  const params = useParams()
  const t = useTranslations()
  const wishlistId = params.id as string
  const locale = params.locale as string

  const [wishlist, setWishlist] = useState<Wishlist | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [shareLink, setShareLink] = useState('')

  useEffect(() => {
    if (!wishlistId) return

    const fetchWishlist = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL ?? '/api'}/wishlists/${wishlistId}`,
          { headers: { 'Content-Type': 'application/json' } },
        )

        if (!response.ok) {
          setError(response.status === 404 ? t.wishlist.messages.notFound : t.auth.somethingWentWrong)
          return
        }

        const data = await response.json()
        setWishlist(data)
      } catch (err) {
        console.error('Failed to fetch wishlist', err)
        setError(t.auth.somethingWentWrong)
      } finally {
        setLoading(false)
      }
    }

    fetchWishlist()
  }, [t, wishlistId])

  useEffect(() => {
    if (!wishlist) return
    const origin = typeof window !== 'undefined' ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL ?? ''
    const base = origin.replace(/\/$/, '')
    const resolvedBase = base || ''
    setShareLink(`${resolvedBase}/list/${wishlist.shareUrl}`)
  }, [wishlist])

  const totals = useMemo(() => {
    if (!wishlist) {
      return { available: 0, claimed: 0 }
    }
    const available = wishlist.items.filter((item) => !item.isClaimed).length
    return { available, claimed: wishlist.items.length - available }
  }, [wishlist])

  const copyLink = async () => {
    if (!shareLink) return
    try {
      await navigator.clipboard.writeText(shareLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Clipboard failed', err)
    }
  }

  const statusLabel =
    wishlist && (t.wishlist.statuses as Record<string, string>)[wishlist.status]
      ? (t.wishlist.statuses as Record<string, string>)[wishlist.status]
      : wishlist?.status

  const emailSubject = encodeURIComponent(`${t.wishlist.share.emailSubject} ${wishlist?.name ?? ''}`)
  const emailBody = encodeURIComponent(`${t.wishlist.share.emailBody}\n${shareLink}`)
  const socialMessage = encodeURIComponent(`${t.wishlist.share.message} ${shareLink}`)
  const encodedLink = encodeURIComponent(shareLink)

  const shareTargets = shareLink
    ? [
        {
          id: 'email',
          label: t.wishlist.share.email,
          icon: Mail,
          href: `mailto:?subject=${emailSubject}&body=${emailBody}`,
        },
        {
          id: 'facebook',
          label: t.wishlist.share.facebook,
          icon: Facebook,
          href: `https://www.facebook.com/sharer/sharer.php?u=${encodedLink}`,
        },
        {
          id: 'twitter',
          label: t.wishlist.share.twitter,
          icon: Twitter,
          href: `https://twitter.com/intent/tweet?url=${encodedLink}&text=${socialMessage}`,
        },
        {
          id: 'whatsapp',
          label: t.wishlist.share.whatsapp,
          icon: MessageCircle,
          href: `https://wa.me/?text=${socialMessage}`,
        },
      ]
    : []

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center gap-3 text-muted-foreground">
        <div className="size-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span>{t.common.loading}</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg font-semibold text-foreground">{error}</p>
        <Button onClick={() => router.push(`/${locale}/dashboard`)}>{t.nav.dashboard}</Button>
      </div>
    )
  }

  if (!wishlist) {
    return null
  }

  return (
    <div className="px-4 py-10">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 size-4" />
            {t.common.back}
          </Button>
          <Button variant="outline" size="sm" onClick={copyLink} disabled={!shareLink}>
            <Copy className="mr-2 size-4" />
            {copied ? t.common.copied : t.common.copy}
          </Button>
        </div>

        <section className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="rounded-3xl border border-border/60 bg-card/80 p-8 shadow-sm">
            <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">
              {wishlist.user.name || wishlist.user.email}
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-foreground">{wishlist.name}</h1>
            {wishlist.description && <p className="mt-2 text-base text-muted-foreground">{wishlist.description}</p>}

            <div className="mt-6 flex flex-wrap gap-2">
              <Badge variant="secondary" className="capitalize">
                {statusLabel}
              </Badge>
              <Badge variant="outline">
                {wishlist.items.length} {wishlist.items.length === 1 ? t.wishlist.item : t.wishlist.items}
              </Badge>
              <Badge variant="outline">
                {totals.available} {t.wishlist.availableItems}
              </Badge>
            </div>

            <p className="mt-6 text-sm text-muted-foreground">
              {t.wishlist.createdAt}: {new Date(wishlist.createdAt).toLocaleDateString()}
            </p>
          </div>

          <div className="rounded-3xl border border-border/60 bg-card/80 p-6 shadow-sm">
            <div className="space-y-2">
              <p className="text-sm font-medium text-foreground">{t.wishlist.share.title}</p>
              <p className="text-xs text-muted-foreground">{t.wishlist.share.description}</p>
            </div>

            <div className="mt-4 grid gap-2">
              {shareTargets.map((target) => (
                <Button key={target.id} asChild variant="outline" size="sm">
                  <a href={target.href} target="_blank" rel="noreferrer">
                    <target.icon className="mr-2 size-4" />
                    {target.label}
                  </a>
                </Button>
              ))}
            </div>

            {shareLink && (
              <div className="mt-5 rounded-2xl border border-border/60 bg-background/60 p-4 text-center">
                <div className="mx-auto flex h-40 w-40 items-center justify-center rounded-2xl bg-white dark:bg-background">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareLink)}`}
                    alt={t.wishlist.share.qrCode}
                    className="h-36 w-36"
                  />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{t.wishlist.share.qrHint}</p>
              </div>
            )}
          </div>
        </section>

        <section className="space-y-4">
          {wishlist.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
              {t.wishlist.noItems}
            </div>
          ) : (
            wishlist.items.map((item) => (
              <div
                key={item.id}
                className={cn(
                  'rounded-3xl border border-border/60 bg-card/80 p-5 transition hover:border-primary/40',
                  item.isClaimed && 'bg-muted/40 text-muted-foreground',
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-foreground">{item.title}</p>
                    {item.description && <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>}
                  </div>
                  {item.isClaimed && <Badge variant="secondary">{t.wishlist.claimed}</Badge>}
                </div>

                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    aria-disabled={item.isClaimed}
                    className={cn(
                      'mt-4 inline-flex items-center text-sm text-primary hover:underline',
                      item.isClaimed && 'pointer-events-none opacity-70',
                    )}
                  >
                    <ExternalLink className="mr-2 size-4" />
                    {t.wishlist.link}
                  </a>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    </div>
  )
}
