'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTranslations, useLocale } from '@/i18n/context'
import { useAuth } from '@/contexts/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function SignUp() {
  const t = useTranslations()
  const locale = useLocale()
  const { signUp } = useAuth()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      setIsLoading(false)
      return
    }

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long')
      setIsLoading(false)
      return
    }

    try {
      await signUp(formData.name, formData.email, formData.password)
      router.push(`/${locale}/dashboard`)
    } catch (error) {
      setError(error instanceof Error ? error.message : t.auth.somethingWentWrong)
    } finally {
      setIsLoading(false)
    }
  }



  const updateField = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <div className="min-h-[calc(100vh-5rem)] px-4 py-10">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-border/60 bg-card/90 p-8 shadow-lg backdrop-blur">
        <p className="text-center text-xs uppercase tracking-[0.4em] text-muted-foreground">iwishlist</p>
        <h1 className="mt-3 text-center text-3xl font-semibold text-foreground">{t.auth.signUp}</h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          {t.auth.or}{' '}
          <Link href={`/${locale}/auth/signin`} className="text-primary hover:underline">
            {t.auth.signIn}
          </Link>
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {error && (
            <div className="rounded-2xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground" htmlFor="name">
              Full name
            </label>
            <Input
              id="name"
              type="text"
              autoComplete="name"
              required
              value={formData.name}
              onChange={(event) => updateField('name', event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground" htmlFor="email">
              {t.auth.emailAddress}
            </label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={formData.email}
              onChange={(event) => updateField('email', event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground" htmlFor="password">
              {t.auth.password}
            </label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              required
              value={formData.password}
              onChange={(event) => updateField('password', event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground" htmlFor="confirmPassword">
              {t.auth.confirmPassword}
            </label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              value={formData.confirmPassword}
              onChange={(event) => updateField('confirmPassword', event.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? t.auth.signingUp : t.auth.signUp}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm">
          <Link href={`/${locale}`} className="text-primary hover:underline">
            {t.auth.backToHome}
          </Link>
        </div>
      </div>
    </div>
  )
}
