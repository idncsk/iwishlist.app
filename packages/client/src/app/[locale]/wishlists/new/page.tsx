'use client'

import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { useLocale } from '@/i18n/context'
import { PageLoading } from '@/components/page-loading'
import { WishlistWizard } from '@/components/wishlist-wizard'

export default function NewWishlistPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const locale = useLocale()

  if (loading) return <PageLoading />
  if (!user) {
    router.push(`/${locale}/auth/signin`)
    return null
  }

  return <WishlistWizard />
}
