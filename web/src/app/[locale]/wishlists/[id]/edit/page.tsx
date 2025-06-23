"use client"

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Loader2 } from 'lucide-react'

export default function EditWishlistPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const wishlistId = params.id as string
  const locale = params.locale as string

  useEffect(() => {
    // For now, redirect back to the wishlist view with proper locale
    // TODO: Implement full edit functionality
    if (wishlistId && locale) {
      const timer = setTimeout(() => {
        router.push(`/${locale}/wishlists/${wishlistId}`)
      }, 2000)
      return () => clearTimeout(timer)
    }
  }, [wishlistId, locale, router])

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-6">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-muted-foreground">Loading...</span>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    router.push(`/${locale}/auth/signin`)
    return null
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Edit Feature Coming Soon</CardTitle>
          <CardDescription>
            The edit functionality is being developed. Redirecting you back to the wishlist...
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <Button
            variant="outline"
            onClick={() => router.push(`/${locale}/wishlists/${wishlistId}`)}
            className="w-full"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Go Back Now
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
