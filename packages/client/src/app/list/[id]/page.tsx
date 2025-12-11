import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getLocale } from '@/i18n/locale'

interface ListRedirectProps {
  params: { id: string }
}

export default async function ListRedirect({ params }: ListRedirectProps) {
  const headersList = await headers()
  const acceptLanguage = headersList.get('accept-language') ?? ''

  const mockRequest = new Request('http://localhost', {
    headers: {
      'accept-language': acceptLanguage,
    },
  })

  const locale = getLocale(mockRequest)

  redirect(`/${locale}/l/${params.id}`)
}
