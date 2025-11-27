'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Copy, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

// ===== Types =====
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

// ===== Component =====
export default function WishlistPage() {
  const router = useRouter()
  const params = useParams()
  const wishlistId = params.id as string
  const locale = params.locale as string

  const [wishlist, setWishlist] = useState<Wishlist | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!wishlistId) return

      const fetchWishlist = async () => {
      try {
          const response = await fetch(
            `${process.env.NEXT_PUBLIC_API_URL ?? '/api'}/wishlists/${wishlistId}`,
            {
              headers: {
                'Content-Type': 'application/json'
              }
            }
          )
        if (!response.ok) {
          setError(response.status === 404 ? 'Wishlist not found' : 'Unable to load wishlist')
          return
        }

        const data = await response.json()
        setWishlist(data)
      } catch (err) {
        console.error('Failed to fetch wishlist', err)
        setError('Unable to load wishlist')
      } finally {
        setLoading(false)
      }
    }

    fetchWishlist()
  }, [wishlistId])

  const totals = useMemo(() => {
    if (!wishlist) {
      return { available: 0, claimed: 0 }
    }

    const available = wishlist.items.filter((item) => !item.isClaimed).length
    return {
      available,
      claimed: wishlist.items.length - available,
    }
  }, [wishlist])

  const copyLink = async () => {
    if (!wishlist) return
    const url =
      typeof window === 'undefined' ? '' : `${window.location.origin}/${locale}/l/${wishlist.shareUrl}`

    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Clipboard failed', err)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-muted-foreground">
        <div className="size-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        <span>Loading wishlist...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg font-semibold text-foreground">{error}</p>
        <Button onClick={() => router.push(`/${locale}/dashboard`)}>Go to dashboard</Button>
      </div>
    )
  }

  if (!wishlist) {
    return null
  }

  return (
    <div className="min-h-screen px-4 py-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => router.back()}>
            <ArrowLeft className="mr-2 size-4" />
            Back
          </Button>
          <Button variant="outline" size="sm" onClick={copyLink}>
            <Copy className="mr-2 size-4" />
            {copied ? 'Copied' : 'Copy link'}
          </Button>
        </div>

        <section className="rounded-3xl bg-white/80 p-8 shadow-sm">
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">
            {wishlist.user.name || wishlist.user.email}
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">{wishlist.name}</h1>
          {wishlist.description && (
            <p className="mt-2 text-base text-muted-foreground">{wishlist.description}</p>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            <Badge variant="secondary" className="capitalize">
              {wishlist.status}
            </Badge>
            <Badge variant="outline">{wishlist.items.length} items</Badge>
            <Badge variant="outline">{totals.available} open</Badge>
          </div>

          <p className="mt-6 text-sm text-muted-foreground">
            Created {new Date(wishlist.createdAt).toLocaleDateString()}
          </p>
        </section>

        <section className="space-y-4">
          {wishlist.items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-muted p-8 text-center text-sm text-muted-foreground">
              No items yet.
            </div>
          ) : (
            wishlist.items.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl border border-border bg-white/80 p-5 transition hover:border-primary/40"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-lg font-semibold text-foreground">{item.title}</p>
                    {item.description && (
                      <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                    )}
                  </div>
                  {item.isClaimed && <Badge variant="secondary">Reserved</Badge>}
                </div>

                {item.link && (
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="mr-2 size-4" />
                    Open link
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
