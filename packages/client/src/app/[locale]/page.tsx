'use client'

import Link from 'next/link'
import { Gift, Link2, Shield, Sparkles } from 'lucide-react'
import { useI18n } from '@/i18n/context'
import { PageShell } from '@/components/page-shell'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function HomePage() {
  const { dict, locale } = useI18n()

  const features = [
    {
      icon: Gift,
      title: dict.home.features.easyCreation.title,
      description: dict.home.features.easyCreation.description,
    },
    {
      icon: Link2,
      title: dict.home.features.simpleSharing.title,
      description: dict.home.features.simpleSharing.description,
    },
    {
      icon: Shield,
      title: dict.home.features.privacyProtected.title,
      description: dict.home.features.privacyProtected.description,
    },
  ]

  const steps = [
    dict.home.steps.create,
    dict.home.steps.share,
    dict.home.steps.claim,
  ]

  return (
    <PageShell className="flex flex-col gap-16 py-12 sm:py-20">
      <section className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {dict.home.hero.title}
        </p>
        <h1 className="mt-4 text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
          {dict.home.hero.subtitle}
        </h1>
        <p className="mt-4 text-pretty text-lg text-muted-foreground">{dict.home.hero.description}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href={`/${locale}/auth/signup`}>{dict.home.hero.getStarted}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href={`/${locale}/auth/signin`}>{dict.auth.signIn}</Link>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader>
              <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <feature.icon className="size-5" />
              </div>
              <CardTitle className="text-base">{feature.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-sm leading-relaxed">{feature.description}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-2">
          <Sparkles className="size-5 text-primary" />
          <h2 className="text-lg font-semibold">{dict.home.steps.title}</h2>
        </div>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <p className="text-sm leading-relaxed text-muted-foreground">{step}</p>
            </li>
          ))}
        </ol>
      </section>
    </PageShell>
  )
}
