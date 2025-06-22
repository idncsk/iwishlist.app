"use client"

import { useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'

export default function EditWishlistPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const wishlistId = params.id as string

  useEffect(() => {
    // For now, redirect back to the wishlist view
    // TODO: Implement full edit functionality
    if (wishlistId) {
      router.push(`/wishlists/${wishlistId}`)
    }
  }, [wishlistId, router])

  if (status === 'loading') {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-gray-600">Loading...</div>
    </div>
  }

  if (status === 'unauthenticated') {
    router.push('/auth/signin')
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Edit Feature Coming Soon</h1>
        <p className="text-gray-600 mb-6">The edit functionality is being developed. Redirecting you back to the wishlist...</p>
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
      </div>
    </div>
  )
}
