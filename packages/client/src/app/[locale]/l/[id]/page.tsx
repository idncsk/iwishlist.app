"use client"

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'

export default function ShortWishlistPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string
  const locale = params.locale as string

  useEffect(() => {
    // Redirect to the full wishlist path
    if (id && locale) {
      router.replace(`/${locale}/wishlists/${id}`)
    }
  }, [id, locale, router])

  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center text-muted-foreground">
      Redirecting...
    </div>
  )
}
