'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTranslations, useLocale } from '@/i18n/context'
import { useAuth } from '@/contexts/auth-context'
import { AuthCard } from '@/components/auth-card'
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
    confirmPassword: '',
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    if (formData.password !== formData.confirmPassword) {
      setError(t.auth.passwordMismatch)
      setIsLoading(false)
      return
    }

    if (formData.password.length < 8) {
      setError(t.auth.passwordTooShort)
      setIsLoading(false)
      return
    }

    try {
      await signUp(formData.name, formData.email, formData.password)
      router.push(`/${locale}/dashboard`)
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.somethingWentWrong)
    } finally {
      setIsLoading(false)
    }
  }

  const updateField = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  return (
    <AuthCard
      title={t.auth.signUp}
      subtitle={
        <>
          {t.auth.or}{' '}
          <Link href={`/${locale}/auth/signin`} className="text-primary hover:underline">
            {t.auth.signIn}
          </Link>
        </>
      }
      backHref={`/${locale}`}
      backLabel={t.auth.backToHome}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="name">
            {t.auth.fullName}
          </label>
          <Input
            id="name"
            type="text"
            autoComplete="name"
            required
            value={formData.name}
            onChange={(e) => updateField('name', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="email">
            {t.auth.emailAddress}
          </label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={formData.email}
            onChange={(e) => updateField('email', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="password">
            {t.auth.password}
          </label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            value={formData.password}
            onChange={(e) => updateField('password', e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium" htmlFor="confirmPassword">
            {t.auth.confirmPassword}
          </label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            value={formData.confirmPassword}
            onChange={(e) => updateField('confirmPassword', e.target.value)}
          />
        </div>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? t.auth.signingUp : t.auth.signUp}
        </Button>
      </form>
    </AuthCard>
  )
}
