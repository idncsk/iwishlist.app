# Internationalization (i18n) Setup

This wishlist app supports multiple languages with Slovak as the default and English as an alternative.

## Supported Languages

- **Slovak (sk)** - Default language
- **English (en)** - Secondary language

## How it Works

1. **Language Detection**: The middleware automatically detects the user's preferred language from the `Accept-Language` header
2. **URL Structure**: All routes are prefixed with locale (e.g., `/sk/dashboard`, `/en/dashboard`)
3. **Automatic Redirect**: Users are automatically redirected to their preferred language
4. **Language Switching**: Users can manually switch languages using the language switcher component

## Directory Structure

```
src/i18n/
├── config.ts              # Locale configuration
├── context.tsx             # React context for translations
├── dictionaries/
│   ├── sk.json            # Slovak translations
│   └── en.json            # English translations
├── get-dictionary.ts       # Dictionary loading utility
├── locale.ts              # Language detection utilities
├── index.ts               # Clean exports
└── README.md              # This file
```

## Usage in Components

```tsx
import { useTranslations, useLocale } from '@/i18n/context'

export function MyComponent() {
  const t = useTranslations()
  const locale = useLocale()

  return (
    <div>
      <h1>{t.home.hero.title}</h1>
      <Link href={`/${locale}/dashboard`}>Dashboard</Link>
    </div>
  )
}
```

## Adding New Translations

1. Add the new key-value pairs to both `sk.json` and `en.json`
2. Update the `Dictionary` interface in `get-dictionary.ts` if needed
3. Use the translation in components with `t.section.key`

## Features

- **Automatic language detection** based on browser preferences
- **URL-based routing** with locale prefixes
- **Manual language switching** via UI component
- **Type-safe translations** with TypeScript interfaces
- **Persistent language choice** through URL structure
- **SEO-friendly** with proper lang attributes

## Default Behavior

- Users with Slovak browser language are automatically redirected to `/sk/*` routes
- Users with other languages default to Slovak (as specified in requirements)
- All routes are localized and maintain language consistency
- Language switcher is available on all pages for manual switching 
