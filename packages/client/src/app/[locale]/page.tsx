'use client'

import Link from 'next/link'
import { useI18n } from '@/i18n/context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Gift, Users, Shield, Sparkles } from 'lucide-react'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/ui/theme-toggle'



export default function HomePage() {
  const { dict, locale } = useI18n()

  return (
    <div className="min-h-screen bg-background">
      {/* Header Controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>

      {/* Hero Section */}
      <section className="relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="pt-20 pb-16 text-center lg:pt-32">
            <h1 className="mx-auto max-w-4xl font-display text-5xl font-medium tracking-tight text-foreground sm:text-7xl">
              {dict.home.hero.title}
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg tracking-tight text-muted-foreground">
              {dict.home.hero.subtitle}
            </p>
            <div className="mt-10 flex justify-center gap-x-6">
              <Button asChild size="lg">
                <Link href={`/${locale}/auth/signup`}>
                  {dict.home.hero.getStarted}
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href={`/${locale}/auth/signin`}>
                  {dict.auth.signIn}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-base font-semibold tracking-wide text-primary uppercase">
              {dict.home.features.title}
            </h2>
            <p className="mt-2 text-3xl font-extrabold text-foreground sm:text-4xl">
              {dict.home.features.subtitle}
            </p>
            <p className="mt-4 max-w-2xl text-xl text-muted-foreground lg:mx-auto">
              {dict.home.features.description}
            </p>
          </div>

          <div className="mt-20">
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-2">
              <Card className="relative">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
                      <Gift className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <CardTitle>{dict.home.features.easyCreation.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {dict.home.features.easyCreation.description}
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="relative">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
                      <Users className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <CardTitle>{dict.home.features.simpleSharing.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {dict.home.features.simpleSharing.description}
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="relative">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
                      <Shield className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <CardTitle>{dict.home.features.privacyProtected.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {dict.home.features.privacyProtected.description}
                  </CardDescription>
                </CardContent>
              </Card>

              <Card className="relative">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
                      <Sparkles className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <CardTitle>{dict.home.features.noSurprises.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {dict.home.features.noSurprises.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-background border-t">
        <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 md:flex md:items-center md:justify-between lg:px-8">
          <div className="flex justify-center space-x-6 md:order-2">
            <p className="text-base text-muted-foreground">
              {dict.home.footer.madeWith}
            </p>
          </div>
          <div className="mt-8 md:mt-0 md:order-1">
            <p className="text-center text-base text-muted-foreground">
              {dict.home.footer.copyright}
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
