'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Gift, Menu, Plus, X } from 'lucide-react'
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

export function AppNavbar() {
  const pathname = usePathname()
  const locale = useLocale()
  const t = useTranslations()
  const { user, loading, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const navItems: NavItem[] = [
    { href: `/${locale}`, label: t.nav.home },
    { href: `/${locale}/dashboard`, label: t.nav.dashboard, requiresAuth: true },
  ]

  const normalizedPath = pathname?.replace(/\/$/, '') || '/'

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3">
        <Link
          href={`/${locale}`}
          className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Gift className="size-4" />
          </span>
          <span className="hidden sm:inline">darujmi.sk</span>
        </Link>

        <nav className="hidden flex-1 items-center gap-1 text-sm sm:flex">
          {navItems
            .filter((item) => !item.requiresAuth || Boolean(user))
            .map((item) => {
              const normalizedHref = item.href.replace(/\/$/, '')
              const isActive =
                normalizedPath === normalizedHref ||
                (normalizedHref !== `/${locale}` && normalizedPath.startsWith(`${normalizedHref}/`))

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground',
                    isActive && 'bg-accent text-foreground',
                  )}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {item.label}
                </Link>
              )
            })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <ThemeToggle />
            <LanguageSwitcher />
            {user ? (
              <Button variant="ghost" size="sm" onClick={signOut} disabled={loading}>
                {t.nav.signOut}
              </Button>
            ) : (
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/${locale}/auth/signin`}>{t.nav.signIn}</Link>
              </Button>
            )}
          </div>

          {user ? (
            <Button size="sm" asChild>
              <Link href={`/${locale}/wishlists/new`}>
                <Plus className="size-4 sm:hidden" />
                <span className="hidden sm:inline">{t.dashboard.actions.createWishlist}</span>
              </Link>
            </Button>
          ) : (
            <Button size="sm" asChild className="hidden sm:inline-flex">
              <Link href={`/${locale}/auth/signup`}>{t.nav.signUp}</Link>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="sm:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t.common.cancel : t.nav.dashboard}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-border bg-background px-4 py-3 sm:hidden">
          <nav className="flex flex-col gap-1 text-sm">
            {navItems
              .filter((item) => !item.requiresAuth || Boolean(user))
              .map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-3 py-2.5 text-foreground hover:bg-accent"
                >
                  {item.label}
                </Link>
              ))}
            {!user && (
              <Link
                href={`/${locale}/auth/signup`}
                onClick={() => setMenuOpen(false)}
                className="rounded-md px-3 py-2.5 text-foreground hover:bg-accent"
              >
                {t.nav.signUp}
              </Link>
            )}
          </nav>
          <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
            </div>
            {user && (
              <Button variant="ghost" size="sm" onClick={() => { setMenuOpen(false); signOut() }} disabled={loading}>
                {t.nav.signOut}
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
