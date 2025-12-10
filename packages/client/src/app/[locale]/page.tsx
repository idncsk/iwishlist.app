'use client'

import Link from 'next/link'
import { Gift, Sparkles, Shield } from 'lucide-react'
import { useI18n } from '@/i18n/context'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// ===== Component =====
export default function HomePage() {
  const { dict, locale } = useI18n()

  const tiles = [
    {
      icon: Gift,
      title: dict.home.features.easyCreation.title,
      description: dict.home.features.easyCreation.description,
    },
    {
      icon: Sparkles,
      title: dict.home.features.simpleSharing.title,
      description: dict.home.features.simpleSharing.description,
    },
    {
      icon: Shield,
      title: dict.home.features.privacyProtected.title,
      description: dict.home.features.privacyProtected.description,
    },
  ]

  return (
    <div className="relative min-h-screen overflow-hidden px-4">
      {/* Christmas decorations */}
      <div className="pointer-events-none fixed left-4 top-4 z-0 text-6xl opacity-20 animate-pulse" style={{ animationDuration: '3s' }}>
        🎄
      </div>
      <div className="pointer-events-none fixed right-4 top-20 z-0 text-5xl opacity-20 animate-pulse" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }}>
        🎁
      </div>
      <div className="pointer-events-none fixed left-10 bottom-10 z-0 text-4xl opacity-20 animate-pulse" style={{ animationDuration: '2s', animationDelay: '1s' }}>
        ⭐
      </div>
      <div className="pointer-events-none fixed right-10 bottom-20 z-0 text-5xl opacity-20 animate-pulse" style={{ animationDuration: '2.8s', animationDelay: '0.3s' }}>
        🎅
      </div>
      
      <div className="absolute right-6 top-6 z-10 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center text-center gap-16 py-16">
        <div className="space-y-6">
          <p className="text-xs uppercase tracking-[0.6em] text-muted-foreground flex items-center justify-center gap-2">
            <span className="inline-block animate-pulse" style={{ animationDuration: '2s' }}>🎄</span>
            {dict.home.hero.title}
            <span className="inline-block animate-pulse" style={{ animationDuration: '2s', animationDelay: '1s' }}>🎄</span>
          </p>
          <h1 className="text-balance text-4xl font-semibold text-foreground sm:text-5xl">
            {dict.home.hero.subtitle}
          </h1>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={`/${locale}/auth/signup`}>{dict.home.hero.getStarted}</Link>
            </Button>
            <Button asChild variant="ghost" size="lg" className="w-full sm:w-auto border border-border">
              <Link href={`/${locale}/auth/signin`}>{dict.auth.signIn}</Link>
            </Button>
          </div>
        </div>

        <div className="grid w-full gap-4 sm:grid-cols-3">
          {tiles.map((tile) => (
            <Card key={tile.title} className="bg-white/80 backdrop-blur border-none shadow-sm">
              <CardHeader className="flex flex-row items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <tile.icon className="size-4" />
                </div>
                <CardTitle className="text-left text-base font-semibold">
                  {tile.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-left text-sm leading-relaxed text-muted-foreground">
                  {tile.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>

        <footer className="space-y-2 text-sm text-muted-foreground">
          <p className="flex items-center justify-center gap-2">
            <span className="inline-block animate-pulse" style={{ animationDuration: '1.5s' }}>🎄</span>
            {dict.home.footer.madeWith}
            <span className="inline-block animate-pulse" style={{ animationDuration: '1.5s', animationDelay: '0.75s' }}>🎄</span>
          </p>
          <p>{dict.home.footer.copyright}</p>
        </footer>
      </main>
    </div>
  )
}
