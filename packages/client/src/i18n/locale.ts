import { match as matchLocale } from '@formatjs/intl-localematcher'
import Negotiator from 'negotiator'
import { i18n, type Locale } from './config'

import { i18n, type Locale } from './config'

export const normalizeLocale = (value?: string | null): Locale => {
  if (value && i18n.locales.includes(value as Locale)) {
    return value as Locale
  }
  return i18n.defaultLocale
}

export function getLocale(request: Request): Locale {
  // Get languages from Accept-Language header
  const negotiatorHeaders: Record<string, string> = {}
  const acceptLanguage = request.headers.get('accept-language')

  if (acceptLanguage) {
    negotiatorHeaders['accept-language'] = acceptLanguage
  }

  const languages = new Negotiator({ headers: negotiatorHeaders }).languages()

    try {
      // Match with supported locales - if Slovak is preferred, use it as default
      return matchLocale(languages, i18n.locales, i18n.defaultLocale) as Locale
    } catch {
      return i18n.defaultLocale
    }
}

export function getLocaleFromPathname(pathname: string): Locale | null {
  const segments = pathname.split('/')
  const possibleLocale = segments[1]

  if (i18n.locales.includes(possibleLocale as Locale)) {
    return possibleLocale as Locale
  }

  return null
}

export function removeLocaleFromPathname(pathname: string): string {
  const segments = pathname.split('/')
  const possibleLocale = segments[1]

  if (i18n.locales.includes(possibleLocale as Locale)) {
    return segments.slice(2).join('/') || '/'
  }

  return pathname
}
