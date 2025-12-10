import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { i18n } from './src/i18n/config'
import { getLocale } from './src/i18n/locale'

const legacyLocaleMap: Record<string, string> = {
  sk_SK: 'sk',
  en_US: 'en',
}

export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Skip API routes, static files, etc.
  if (pathname.startsWith('/api/') ||
      pathname.startsWith('/_next/') ||
      pathname.includes('.')) {
    return NextResponse.next()
  }

  // Redirect old locale slugs (sk_SK -> sk, en_US -> en)
  const legacyEntry = Object.entries(legacyLocaleMap).find(
    ([legacy]) => pathname === `/${legacy}` || pathname.startsWith(`/${legacy}/`),
  )

  if (legacyEntry) {
    const [legacy, next] = legacyEntry
    const suffix = pathname.slice(legacy.length + 1)
    const normalizedPath = suffix ? `/${next}/${suffix.replace(/^\/+/, '')}` : `/${next}`
    return NextResponse.redirect(new URL(normalizedPath, request.url))
  }

  if (pathname === '/list' || pathname.startsWith('/list/')) {
    return NextResponse.next()
  }

  // Check if the pathname already includes a locale
  const pathnameHasLocale = i18n.locales.some(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  )

  if (!pathnameHasLocale) {
    // Get the preferred locale
    const locale = getLocale(request)

    // Redirect to the localized path
    const newUrl = new URL(`/${locale}${pathname === '/' ? '' : pathname}`, request.url)
    return NextResponse.redirect(newUrl)
  }

  // If there's already a locale in the pathname, continue normally
  return NextResponse.next()
}

export const config = {
  // Matcher ignoring `/_next/` and `/api/`
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'
  ]
}
