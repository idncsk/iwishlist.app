export const i18n = {
  defaultLocale: 'sk_SK', // Slovak as default
  locales: ['sk_SK', 'en_US'], // Slovak and English support
} as const

export type Locale = (typeof i18n)['locales'][number]
