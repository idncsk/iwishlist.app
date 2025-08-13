export const i18n = {
  defaultLocale: 'sk', // Slovak as default
  locales: ['sk', 'en'], // Slovak and English support
} as const

export type Locale = (typeof i18n)['locales'][number]
