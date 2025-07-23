"use client"

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  Gift,
  Calendar,
  Lock,
  Globe,
  Shield,
  Edit,
  Share2,
  Copy,
  ExternalLink,
  Star,
  Check,
  Clock,
  Users
} from 'lucide-react'
import { ShareWishlistModal } from '@/components/share-wishlist-modal'

interface WishlistItem {
  id: string
  title: string
  description?: string
  priority?: string
  link?: string
  isClaimed: boolean
  claimedAt?: string
  claims?: {
    claimerEmail: string
    claimerName: string
  }[]
}

interface Wishlist {
  id: string
  name: string
  description?: string
  shareUrl: string
  status: string
  accessLevel: string
  expiresAt?: string
  createdAt: string
  items: WishlistItem[]
  user: {
    name?: string
    email: string
  }
}

export default function WishlistPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const params = useParams()
  const wishlistId = params.id as string
  const locale = params.locale as string

  const [wishlist, setWishlist] = useState<Wishlist | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copySuccess, setCopySuccess] = useState(false)
  const [claimingItems, setClaimingItems] = useState<Set<string>>(new Set())
  const [showShareModal, setShowShareModal] = useState(false)

  useEffect(() => {
    if (!wishlistId) return

    const fetchWishlist = async () => {
      try {
        const response = await fetch(`/api/wishlists/${wishlistId}`)

        if (!response.ok) {
          if (response.status === 404) {
            setError('Wishlist not found')
          } else if (response.status === 403) {
            setError('You do not have permission to view this wishlist')
          } else {
            setError('Failed to load wishlist')
          }
          return
        }

        const data = await response.json()
        setWishlist(data)
      } catch (err) {
        console.error('Error fetching wishlist:', err)
        setError('Failed to load wishlist')
      } finally {
        setLoading(false)
      }
    }

    fetchWishlist()
  }, [wishlistId])

  const isOwner = session?.user?.email === wishlist?.user?.email
  const isAuthenticated = status === 'authenticated'

  const handleCopyLink = async () => {
    if (!wishlist) return

    const shareUrl = `${window.location.origin}/${locale}/l/${wishlist.shareUrl}`

    try {
      // Try modern clipboard API first (requires HTTPS or localhost)
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl)
        setCopySuccess(true)
        setTimeout(() => setCopySuccess(false), 2000)
        return
      }

      // Fallback method for HTTP or older browsers
      const textArea = document.createElement('textarea')
      textArea.value = shareUrl
      textArea.style.position = 'fixed'
      textArea.style.left = '-999999px'
      textArea.style.top = '-999999px'
      document.body.appendChild(textArea)
      textArea.focus()
      textArea.select()

      const successful = document.execCommand('copy')
      document.body.removeChild(textArea)

      if (successful) {
        setCopySuccess(true)
        setTimeout(() => setCopySuccess(false), 2000)
      } else {
        throw new Error('Copy command failed')
      }
    } catch (err) {
      console.error('Failed to copy link:', err)
      // Show the URL in an alert as final fallback
      alert(`Copy this link: ${shareUrl}`)
    }
  }

    const handleShare = async () => {
    if (!wishlist) return

    // On mobile devices, try native sharing first
    if (navigator.share) {
      const shareUrl = `${window.location.origin}/${locale}/l/${wishlist.shareUrl}`
      const text = `Check out my wishlist: ${wishlist.name}`

      try {
        await navigator.share({
          title: wishlist.name,
          text: text,
          url: shareUrl,
        })
        return
      } catch (err) {
        // If native sharing fails, fall through to modal
        console.error('Native share failed:', err)
      }
    }

    // Show the share modal for email sharing and link copying
    setShowShareModal(true)
  }

  const handleClaimItem = async (itemId: string) => {
    if (!wishlist || claimingItems.has(itemId)) return

    setClaimingItems(prev => new Set(prev).add(itemId))

    try {
      const response = await fetch(`/api/wishlists/${wishlist.id}/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ itemId })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to reserve item')
      }

      // Update the wishlist state to reflect the claimed item
      setWishlist(prev => {
        if (!prev) return prev
        return {
          ...prev,
          items: prev.items.map(item =>
            item.id === itemId
              ? { ...item, isClaimed: true, claimedAt: new Date().toISOString() }
              : item
          )
        }
      })

      // Show success feedback
      alert('Item reserved successfully!')

    } catch (error) {
      console.error('Error claiming item:', error)
      alert(error instanceof Error ? error.message : 'Failed to reserve item')
    } finally {
      setClaimingItems(prev => {
        const newSet = new Set(prev)
        newSet.delete(itemId)
        return newSet
      })
    }
  }

  const handleUnclaimItem = async (itemId: string) => {
    if (!wishlist || claimingItems.has(itemId)) return

    setClaimingItems(prev => new Set(prev).add(itemId))

    try {
      const response = await fetch(`/api/wishlists/${wishlist.id}/claim`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ itemId })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to remove reservation')
      }

      // Update the wishlist state to reflect the unclaimed item
      setWishlist(prev => {
        if (!prev) return prev
        return {
          ...prev,
          items: prev.items.map(item =>
            item.id === itemId
              ? { ...item, isClaimed: false, claimedAt: undefined }
              : item
          )
        }
      })

      // Show success feedback
      alert('Reservation removed successfully!')

    } catch (error) {
      console.error('Error unclaiming item:', error)
      alert(error instanceof Error ? error.message : 'Failed to remove reservation')
    } finally {
      setClaimingItems(prev => {
        const newSet = new Set(prev)
        newSet.delete(itemId)
        return newSet
      })
    }
  }

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'MUST_HAVE':
        return <Star className="h-4 w-4 text-red-500 fill-current" />
      case 'NICE_TO_HAVE':
        return <Star className="h-4 w-4 text-yellow-500 fill-current" />
      case 'IF_YOU_INSIST':
        return <Star className="h-4 w-4 text-gray-400" />
      default:
        return null
    }
  }

  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'MUST_HAVE':
        return 'Must have'
      case 'NICE_TO_HAVE':
        return 'Nice to have'
      case 'IF_YOU_INSIST':
        return 'If you insist'
      default:
        return null
    }
  }

  const getAccessIcon = (accessLevel: string) => {
    switch (accessLevel) {
      case 'public':
        return <Globe className="h-4 w-4 text-green-600" />
      case 'protected':
        return <Shield className="h-4 w-4 text-yellow-600" />
      case 'private':
        return <Lock className="h-4 w-4 text-red-600" />
      default:
        return <Globe className="h-4 w-4 text-green-600" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading wishlist...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Gift className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-foreground mb-2">Oops!</h1>
          <p className="text-muted-foreground mb-6">{error}</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-primary-foreground bg-primary hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    )
  }

  if (!wishlist) {
    return null
  }

  const availableItems = wishlist.items.filter(item => !item.isClaimed)
  const claimedItems = wishlist.items.filter(item => item.isClaimed)

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <button
              onClick={() => router.back()}
              className="text-gray-600 hover:text-gray-900 flex items-center text-sm font-medium"
            >
              ← Back
            </button>

            {isOwner && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => router.push(`/${locale}/wishlists/${wishlist.id}/edit`)}
                  className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </button>
                <button
                  onClick={handleShare}
                  className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <Share2 className="h-4 w-4 mr-1" />
                  Share
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Authentication Banner for Unauthenticated Users */}
        {!isAuthenticated && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <Users className="h-5 w-5 text-blue-600 mr-3" />
              <div className="flex-1">
                <h3 className="text-sm font-medium text-blue-800">
                  Sign in to reserve items
                </h3>
                <p className="text-sm text-blue-700 mt-1">
                  You can view this wishlist, but you'll need to sign in to reserve items for yourself.
                </p>
              </div>
              <button
                onClick={() => router.push('/auth/signin')}
                className="ml-4 inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Sign In
              </button>
            </div>
          </div>
        )}
        {/* Wishlist Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{wishlist.name}</h1>
              {wishlist.description && (
                <p className="text-gray-600 mb-4">{wishlist.description}</p>
              )}

              <div className="flex items-center space-x-6 text-sm text-gray-500">
                <div className="flex items-center">
                  <Users className="h-4 w-4 mr-1" />
                  {wishlist.user.name || wishlist.user.email}
                </div>

                <div className="flex items-center">
                  {getAccessIcon(wishlist.accessLevel)}
                  <span className="ml-1 capitalize">{wishlist.accessLevel}</span>
                </div>

                {wishlist.expiresAt && (
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    Expires {new Date(wishlist.expiresAt).toLocaleDateString()}
                  </div>
                )}

                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  Created {new Date(wishlist.createdAt).toLocaleDateString()}
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end space-y-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                wishlist.status === 'active'
                  ? 'bg-green-100 text-green-800'
                  : wishlist.status === 'fulfilled'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {wishlist.status}
              </span>

              {!isOwner && (
                <button
                  onClick={handleCopyLink}
                  className={`inline-flex items-center px-2 py-1 text-xs transition-colors ${
                    copySuccess
                      ? 'text-green-600 hover:text-green-700'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {copySuccess ? (
                    <Check className="h-3 w-3 mr-1 text-green-600" />
                  ) : (
                    <Copy className="h-3 w-3 mr-1" />
                  )}
                  {copySuccess ? 'Copied!' : 'Copy Link'}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <Gift className="h-8 w-8 text-green-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Available Items</p>
                <p className="text-2xl font-semibold text-gray-900">{availableItems.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <Check className="h-8 w-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Claimed Items</p>
                <p className="text-2xl font-semibold text-gray-900">{claimedItems.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center">
              <Star className="h-8 w-8 text-yellow-600" />
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-500">Total Items</p>
                <p className="text-2xl font-semibold text-gray-900">{wishlist.items.length}</p>
              </div>
            </div>
          </div>
        </div>

                {/* Items List */}
        {wishlist.items.length > 0 ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 divide-y divide-gray-200">
            {wishlist.items.map((item, index) => (
              <div key={item.id} className={`p-6 ${item.isClaimed ? 'bg-gray-50' : ''}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 text-sm font-medium">
                        {wishlist.items.length - index}
                      </span>
                      <h3 className={`text-lg font-medium ${item.isClaimed ? 'text-gray-700' : 'text-gray-900'}`}>
                        {item.title}
                      </h3>
                      {item.priority && (
                        <div className="flex items-center space-x-1">
                          {getPriorityIcon(item.priority)}
                          <span className="text-xs text-gray-500">{getPriorityText(item.priority)}</span>
                        </div>
                      )}
                    </div>

                    {item.description && (
                      <p className={`text-sm mb-3 ml-9 ${item.isClaimed ? 'text-gray-500' : 'text-gray-600'}`}>
                        {item.description}
                      </p>
                    )}

                    <div className="flex items-center space-x-4 ml-9">
                      {item.link && (
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-sm text-indigo-600 hover:text-indigo-500"
                        >
                          <ExternalLink className="h-4 w-4 mr-1" />
                          View Details
                        </a>
                      )}

                      {item.claimedAt && (
                        <p className="text-xs text-gray-400">
                          Claimed on {new Date(item.claimedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 ml-4">
                    {item.isClaimed ? (
                      <div className="flex items-center space-x-2">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <Check className="h-3 w-3 mr-1" />
                          Claimed
                        </span>
                        {/* Allow users to unclaim their own reservations */}
                        {item.claims?.some(claim => claim.claimerEmail === session?.user?.email) && (
                          <button
                            onClick={() => handleUnclaimItem(item.id)}
                            disabled={claimingItems.has(item.id)}
                            className="inline-flex items-center px-2 py-1 text-xs text-red-600 hover:text-red-800 disabled:opacity-50"
                            title="Remove your reservation"
                          >
                            {claimingItems.has(item.id) ? 'Removing...' : 'Remove Reservation'}
                          </button>
                        )}
                      </div>
                                        ) : !isOwner ? (
                      isAuthenticated ? (
                        <button
                          onClick={() => handleClaimItem(item.id)}
                          disabled={claimingItems.has(item.id)}
                          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {claimingItems.has(item.id) ? 'Reserving...' : 'Reserve This'}
                        </button>
                      ) : (
                        <button
                          onClick={() => router.push('/auth/signin')}
                          className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                          Sign In to Reserve
                        </button>
                      )
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <Gift className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No items yet</h3>
            <p className="text-gray-500">
              {isOwner
                ? "Add some items to your wishlist to get started!"
                : "This wishlist doesn't have any items yet."
              }
            </p>
          </div>
        )}
      </main>

      {/* Share Modal */}
      {wishlist && (
        <ShareWishlistModal
          isOpen={showShareModal}
          onClose={() => setShowShareModal(false)}
          wishlistId={wishlist.id}
          wishlistName={wishlist.name}
          shareUrl={`${window.location.origin}/${locale}/l/${wishlist.shareUrl}`}
          locale={locale}
        />
      )}
    </div>
  )
}
