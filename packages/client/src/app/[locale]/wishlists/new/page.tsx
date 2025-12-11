'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { useTranslations, useLocale } from '@/i18n/context'
import { wishlistsAPI } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

type AccessLevel = 'public' | 'protected' | 'private'

interface DraftItem {
  id: string
  title: string
  note: string
  link: string
  priority: string
}

const createDraftItem = (): DraftItem => ({
  id: Math.random().toString(36).slice(2),
  title: '',
  note: '',
  link: '',
  priority: '',
})

export default function NewWishlistPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [occasion, setOccasion] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [accessLevel, setAccessLevel] = useState<AccessLevel>('public')
  const [password, setPassword] = useState('')
  const [items, setItems] = useState<DraftItem[]>([createDraftItem()])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (loading) {
    return (
      <div className="flex min-h-[calc(100vh-5rem)] items-center justify-center text-muted-foreground">
        {t.common.loading}
      </div>
    )
  }

  if (!user) {
    router.push(`/${locale}/auth/signin`)
    return null
  }

  const filledItemsCount = items.filter((item) => item.title.trim()).length
  const showItemWarning = filledItemsCount > 20

  const addItem = () => setItems((prev) => [createDraftItem(), ...prev])

  const removeItem = (id: string) => {
    if (items.length === 1) return
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const updateItem = (id: string, field: keyof DraftItem, value: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const trimmedName = name.trim()
    const trimmedDescription = description.trim()
    const trimmedPassword = password.trim()

    if (!trimmedName) {
      setError(t.wishlist.form.validation.nameRequired)
      return
    }

    if (trimmedName.length > 64) {
      setError(t.wishlist.form.validation.nameMaxLength)
      return
    }

    if (trimmedDescription.length > 256) {
      setError(t.wishlist.form.validation.descriptionMaxLength)
      return
    }

    if (accessLevel !== 'public' && !trimmedPassword) {
      setError(t.wishlist.form.validation.passwordRequired)
      return
    }

    const preparedItems = items
      .filter((item) => item.title.trim())
      .map((item) => ({
        title: item.title.trim(),
        description: item.note.trim() || undefined,
        link: item.link.trim() || undefined,
        priority: item.priority || undefined,
      }))

    if (!preparedItems.length) {
      setError(t.wishlist.form.validation.itemsRequired)
      return
    }

    for (const item of preparedItems) {
      if (item.title.length > 128) {
        setError(t.wishlist.form.validation.itemTitleMaxLength)
        return
      }
      if (item.description && item.description.length > 2048) {
        setError(t.wishlist.form.validation.itemDescriptionMaxLength)
        return
      }
    }

    setSubmitting(true)
    try {
      const wishlist = await wishlistsAPI.createWishlist({
        name: trimmedName,
        description: trimmedDescription || undefined,
        occasion: occasion || undefined,
        expiresAt: expiresAt || undefined,
        accessLevel,
        password: accessLevel === 'public' ? undefined : trimmedPassword,
        items: preparedItems,
      })
      router.push(`/${locale}/wishlists/${wishlist.id}`)
    } catch (err) {
      console.error(err)
      setError(t.auth.somethingWentWrong)
    } finally {
      setSubmitting(false)
    }
  }

  const accessOptions = [
    {
      value: 'public',
      title: t.wishlist.form.privacyAccess.public.title,
      description: t.wishlist.form.privacyAccess.public.description,
    },
    {
      value: 'protected',
      title: t.wishlist.form.privacyAccess.protected.title,
      description: t.wishlist.form.privacyAccess.protected.description,
    },
    {
      value: 'private',
      title: t.wishlist.form.privacyAccess.private.title,
      description: t.wishlist.form.privacyAccess.private.description,
    },
  ] as const

  const occasionOptions = [
    { value: '', label: t.common.optional },
    { value: 'birthday', label: t.wishlist.form.occasions.birthday },
    { value: 'wedding', label: t.wishlist.form.occasions.wedding },
    { value: 'baby', label: t.wishlist.form.occasions.baby },
    { value: 'christmas', label: t.wishlist.form.occasions.christmas },
    { value: 'other', label: t.wishlist.form.occasions.other },
  ]

  const priorityOptions = [
    { value: '', label: t.common.optional },
    { value: 'MUST_HAVE', label: t.wishlist.priority.mustHave },
    { value: 'NICE_TO_HAVE', label: t.wishlist.priority.niceToHave },
    { value: 'IF_YOU_INSIST', label: t.wishlist.priority.ifYouInsist },
  ]

  return (
    <div className="px-4 py-10">
      <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">darujmi</p>
            <h1 className="mt-2 text-3xl font-light tracking-tight text-foreground">
              {t.wishlist.form.createWishlist}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="ghost" onClick={() => router.push(`/${locale}/dashboard`)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={submitting} className="min-w-[140px]">
              {submitting ? t.wishlist.form.creating : t.common.create}
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground" htmlFor="name">
                {t.wishlist.form.wishlistName}
              </label>
              <Input
                id="name"
                maxLength={64}
                placeholder={t.wishlist.form.wishlistNamePlaceholder}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground" htmlFor="description">
                {t.wishlist.form.description}
              </label>
              <Textarea
                id="description"
                maxLength={256}
                placeholder={t.wishlist.form.descriptionPlaceholder}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={4}
                className="resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">{t.wishlist.form.occasion}</label>
              <Select value={occasion} onValueChange={setOccasion}>
                <SelectTrigger>
                  <SelectValue placeholder={t.wishlist.form.occasionPlaceholder} />
                </SelectTrigger>
                <SelectContent>
                  {occasionOptions.map((option) => (
                    <SelectItem key={option.value || 'none'} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground" htmlFor="expires">
                {t.wishlist.form.expirationDate} <span className="text-muted-foreground">({t.common.optional})</span>
              </label>
              <Input
                id="expires"
                type="date"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">{t.wishlist.form.expirationDateHelper}</p>
            </div>

            <div className="space-y-3 rounded-2xl border border-border/60 bg-card/80 p-4">
              <div>
                <p className="text-sm font-medium text-foreground">{t.wishlist.form.privacyAccess.title}</p>
                <p className="text-xs text-muted-foreground">{t.wishlist.form.privacyAccess.description}</p>
              </div>

              <RadioGroup value={accessLevel} onValueChange={(value) => setAccessLevel(value as AccessLevel)}>
                {accessOptions.map((option) => (
                  <label
                    key={option.value}
                    className="flex gap-3 rounded-xl border border-border/60 bg-background/50 p-3 transition hover:border-primary/40"
                  >
                    <RadioGroupItem value={option.value} />
                    <div>
                      <p className="text-sm font-medium capitalize text-foreground">{option.title}</p>
                      <p className="text-xs text-muted-foreground">{option.description}</p>
                    </div>
                  </label>
                ))}
              </RadioGroup>

              {accessLevel !== 'public' && (
                <div className="space-y-2 pt-2">
                  <label className="text-sm font-medium text-foreground" htmlFor="password">
                    {t.wishlist.form.password}
                  </label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">{t.wishlist.form.passwordRequired}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-medium">{t.wishlist.form.wishlistItems.title}</h2>
                <p className="text-sm text-muted-foreground">{t.wishlist.form.wishlistItems.description}</p>
              </div>
              <Button type="button" size="icon" className="rounded-full" onClick={addItem}>
                <Plus className="h-5 w-5" />
              </Button>
            </div>

            {showItemWarning && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm text-amber-800 dark:text-amber-100">
                {t.wishlist.form.validation.tooManyItems}
              </div>
            )}

            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="group grid grid-cols-1 gap-3 rounded-2xl border border-border/70 bg-card/80 p-4 shadow-sm md:grid-cols-12 md:items-start"
                >
                  <div className="md:col-span-4">
                    <Input
                      placeholder={t.wishlist.form.itemTitlePlaceholder}
                      value={item.title}
                      maxLength={128}
                      onChange={(event) => updateItem(item.id, 'title', event.target.value)}
                      className="font-medium"
                    />
                  </div>

                  <div className="md:col-span-4">
                    <Textarea
                      placeholder={t.wishlist.form.itemDescriptionPlaceholder}
                      value={item.note}
                      maxLength={2048}
                      onChange={(event) => updateItem(item.id, 'note', event.target.value)}
                      rows={2}
                      className="resize-none"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Select value={item.priority} onValueChange={(value) => updateItem(item.id, 'priority', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder={t.wishlist.form.itemPriority} />
                      </SelectTrigger>
                      <SelectContent>
                        {priorityOptions.map((option) => (
                          <SelectItem key={option.value || 'none'} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="md:col-span-2">
                    <Input
                      type="url"
                      placeholder={t.wishlist.form.itemLinkPlaceholder}
                      value={item.link}
                      onChange={(event) => updateItem(item.id, 'link', event.target.value)}
                    />
                  </div>

                  <div className="flex items-center justify-end md:col-span-12">
                    {items.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
