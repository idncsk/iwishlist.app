import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { getLocale } from '@/i18n/locale'

export default async function RootPage() {
  const headersList = await headers()
  const acceptLanguage = headersList.get('accept-language') || ''

  // Create a mock request object to use with getLocale
  const mockRequest = new Request('http://localhost', {
    headers: {
      'accept-language': acceptLanguage
    }
  })

  const locale = getLocale(mockRequest)

  // Redirect to the appropriate locale
  redirect(`/${locale}`)
}
