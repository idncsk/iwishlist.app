'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { useLocale, useTranslations } from '@/i18n/context'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/ui/theme-toggle'

interface NavItem {
  href: string
  label: string
  requiresAuth?: boolean
}

const BRAND = 'darujmi.sk'

export function AppNavbar() {
  const pathname = usePathname()
  const locale = useLocale()
  const t = useTranslations()
  const { user, loading, signOut } = useAuth()

  const navItems: NavItem[] = [
    { href: `/${locale}`, label: t.nav.home },
    { href: `/${locale}/dashboard`, label: t.nav.dashboard, requiresAuth: true },
  ]

  const normalizedPath = pathname?.replace(/\/$/, '') || '/'

  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <Link href={`/${locale}`} className="text-base font-semibold tracking-tight text-foreground">
          {BRAND}
        </Link>

        <nav className="flex flex-1 flex-wrap items-center gap-2 text-sm">
          {navItems
            .filter((item) => !item.requiresAuth || Boolean(user))
            .map((item) => {
              const normalizedHref = item.href.replace(/\/$/, '')
              const isActive =
                normalizedPath === normalizedHref ||
                (normalizedHref !== '/' && normalizedPath.startsWith(`${normalizedHref}/`))

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'rounded-full px-3 py-1 text-muted-foreground transition-colors hover:text-foreground',
                    isActive && 'bg-primary/10 text-foreground',
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              )
            })}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />

          {user ? (
            <>
              <Button variant="ghost" size="sm" onClick={signOut} disabled={loading}>
                {t.nav.signOut}
              </Button>
              <Button size="sm" asChild>
                <Link href={`/${locale}/wishlists/new`}>+ {t.dashboard.actions.createWishlist}</Link>
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/${locale}/auth/signin`}>{t.nav.signIn}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href={`/${locale}/auth/signup`}>{t.nav.signUp}</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
