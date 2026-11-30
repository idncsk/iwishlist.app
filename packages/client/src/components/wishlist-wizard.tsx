'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ChevronDown, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useLocale, useTranslations } from '@/i18n/context'
import { wishlistsAPI, APIError, type WishlistDetail } from '@/lib/api'
import { ITEM_TYPES, type ItemType } from '@/lib/item-types'
import { PageShell } from '@/components/page-shell'
import { ShareCard } from '@/components/share-card'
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
import { cn } from '@/lib/utils'

type AccessLevel = 'public' | 'protected' | 'private'

interface WizardItem {
  id: string
  title: string
  note: string
  link: string
  type: ItemType | ''
}

const newWizardItem = (): WizardItem => ({
  id: `item-${Math.random().toString(36).slice(2)}`,
  title: '',
  note: '',
  link: '',
  type: '',
})

const STEP_COUNT = 3

export function WishlistWizard() {
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations()

  const [step, setStep] = useState(1)

  // Step 1 — create list
  const [name, setName] = useState('')
  const [occasion, setOccasion] = useState('')
  const [description, setDescription] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [accessLevel, setAccessLevel] = useState<AccessLevel>('public')
  const [password, setPassword] = useState('')
  const [showMoreStep1, setShowMoreStep1] = useState(false)

  // Step 2 — items
  const [items, setItems] = useState<WizardItem[]>([])
  const [draft, setDraft] = useState<WizardItem>(newWizardItem())
  const [showMoreDraft, setShowMoreDraft] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [created, setCreated] = useState<WishlistDetail | null>(null)

  const occasionOptions = [
    { value: 'none', label: t.common.optional },
    { value: 'birthday', label: t.wishlist.form.occasions.birthday },
    { value: 'wedding', label: t.wishlist.form.occasions.wedding },
    { value: 'baby', label: t.wishlist.form.occasions.baby },
    { value: 'christmas', label: t.wishlist.form.occasions.christmas },
    { value: 'other', label: t.wishlist.form.occasions.other },
  ]

  const accessOptions = [
    { value: 'public', title: t.wishlist.form.privacyAccess.public.title, description: t.wishlist.form.privacyAccess.public.description },
    { value: 'protected', title: t.wishlist.form.privacyAccess.protected.title, description: t.wishlist.form.privacyAccess.protected.description },
    { value: 'private', title: t.wishlist.form.privacyAccess.private.title, description: t.wishlist.form.privacyAccess.private.description },
  ] as const

  const goStep1 = () => {
    const trimmedName = name.trim()
    if (!trimmedName) return setError(t.wishlist.form.validation.nameRequired)
    if (trimmedName.length > 64) return setError(t.wishlist.form.validation.nameMaxLength)
    if (description.trim().length > 256) return setError(t.wishlist.form.validation.descriptionMaxLength)
    if (accessLevel !== 'public' && !password.trim()) return setError(t.wishlist.form.validation.passwordRequired)
    setError('')
    setStep(2)
  }

  const addDraftItem = () => {
    const trimmedTitle = draft.title.trim()
    if (!trimmedTitle) return
    if (trimmedTitle.length > 128) return setError(t.wishlist.form.validation.itemTitleMaxLength)
    if (draft.note.trim().length > 2048) return setError(t.wishlist.form.validation.itemDescriptionMaxLength)
    setError('')
    setItems((prev) => [...prev, { ...draft, title: trimmedTitle }])
    setDraft(newWizardItem())
    setShowMoreDraft(false)
  }

  const removeItem = (id: string) => setItems((prev) => prev.filter((item) => item.id !== id))

  const handleSubmit = async () => {
    setError('')
    const pending = draft.title.trim() ? [...items, { ...draft, title: draft.title.trim() }] : items
    if (!pending.length) return setError(t.wishlist.form.validation.itemsRequired)

    setSubmitting(true)
    try {
      const trimmedPassword = password.trim()
      const wishlist = await wishlistsAPI.createWishlist({
        name: name.trim(),
        description: description.trim() || undefined,
        occasion: occasion || undefined,
        expiresAt: expiresAt || undefined,
        accessLevel,
        password: accessLevel === 'public' ? undefined : trimmedPassword,
        items: pending.map((item) => ({
          title: item.title,
          description: item.note.trim() || undefined,
          link: item.link.trim() || undefined,
          type: item.type || undefined,
        })),
      })
      setCreated(wishlist)
      setItems([])
      setDraft(newWizardItem())
      toast.success(t.wishlist.messages.wishlistCreated)
      setStep(3)
    } catch (err) {
      setError(err instanceof APIError ? err.message : t.auth.somethingWentWrong)
    } finally {
      setSubmitting(false)
    }
  }

  const shareLink = created && typeof window !== 'undefined' ? `${window.location.origin}/list/${created.shareUrl}` : ''

  return (
    <PageShell width="md" className="space-y-6 pb-28">
      <div className="flex items-center justify-center gap-2">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex items-center gap-2">
            <div
              className={cn(
                'flex size-8 items-center justify-center rounded-full border text-sm font-medium',
                step === n && 'border-primary bg-primary text-primary-foreground',
                step > n && 'border-primary/40 bg-primary/10 text-primary',
                step < n && 'border-border text-muted-foreground',
              )}
            >
              {step > n ? <Check className="size-4" /> : n}
            </div>
            <span className={cn('hidden text-sm sm:inline', step === n ? 'font-medium' : 'text-muted-foreground')}>
              {n === 1 ? t.wishlist.wizard.steps.createList : n === 2 ? t.wishlist.wizard.steps.addItems : t.wishlist.wizard.steps.share}
            </span>
            {n < STEP_COUNT && <div className="h-px w-6 bg-border sm:w-10" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="name">{t.wishlist.form.wishlistName}</label>
            <Input
              id="name"
              autoFocus
              maxLength={64}
              placeholder={t.wishlist.form.wishlistNamePlaceholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t.wishlist.form.occasion}</label>
            <Select value={occasion || 'none'} onValueChange={(v) => setOccasion(v === 'none' ? '' : v)}>
              <SelectTrigger><SelectValue placeholder={t.wishlist.form.occasionPlaceholder} /></SelectTrigger>
              <SelectContent>
                {occasionOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <button
            type="button"
            onClick={() => setShowMoreStep1((v) => !v)}
            className="flex w-full items-center justify-between rounded-lg border bg-card px-4 py-3 text-sm font-medium"
          >
            {t.wishlist.wizard.moreOptions}
            <ChevronDown className={cn('size-4 transition-transform', showMoreStep1 && 'rotate-180')} />
          </button>

          {showMoreStep1 && (
            <div className="space-y-5 rounded-lg border bg-card p-4">
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="description">{t.wishlist.form.description}</label>
                <Textarea id="description" maxLength={256} placeholder={t.wishlist.form.descriptionPlaceholder} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="resize-none" />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="expires">
                  {t.wishlist.form.expirationDate} <span className="text-muted-foreground">({t.common.optional})</span>
                </label>
                <Input id="expires" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium">{t.wishlist.form.privacyAccess.title}</p>
                <RadioGroup value={accessLevel} onValueChange={(v) => setAccessLevel(v as AccessLevel)}>
                  {accessOptions.map((option) => (
                    <label key={option.value} className="flex gap-3 rounded-lg border bg-background p-3 transition hover:border-primary/40">
                      <RadioGroupItem value={option.value} />
                      <div>
                        <p className="text-sm font-medium">{option.title}</p>
                        <p className="text-xs text-muted-foreground">{option.description}</p>
                      </div>
                    </label>
                  ))}
                </RadioGroup>
                {accessLevel !== 'public' && (
                  <div className="space-y-2 pt-1">
                    <label className="text-sm font-medium" htmlFor="password">{t.wishlist.form.password}</label>
                    <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5">
          {items.length > 0 && (
            <div className="space-y-2">
              {items.map((item) => {
                const typeConfig = ITEM_TYPES.find((tp) => tp.value === item.type)
                return (
                  <div key={item.id} className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
                      {typeConfig ? <typeConfig.icon className="size-4" /> : <Plus className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.title}</span>
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}

          <div className="space-y-4 rounded-lg border bg-card p-4">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {ITEM_TYPES.map((tp) => (
                <button
                  key={tp.value}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, type: prev.type === tp.value ? '' : tp.value }))}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-lg border p-2 text-xs transition',
                    draft.type === tp.value ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/40',
                  )}
                >
                  <tp.icon className="size-5" />
                  {t.wishlist.itemTypes[tp.labelKey]}
                </button>
              ))}
            </div>

            <Input
              placeholder={t.wishlist.form.itemTitlePlaceholder}
              value={draft.title}
              maxLength={128}
              onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
            />

            <button
              type="button"
              onClick={() => setShowMoreDraft((v) => !v)}
              className="flex w-full items-center justify-between text-sm font-medium text-muted-foreground"
            >
              {t.wishlist.wizard.moreOptions}
              <ChevronDown className={cn('size-4 transition-transform', showMoreDraft && 'rotate-180')} />
            </button>

            {showMoreDraft && (
              <div className="space-y-3">
                <Textarea
                  placeholder={t.wishlist.form.itemDescriptionPlaceholder}
                  value={draft.note}
                  maxLength={2048}
                  onChange={(e) => setDraft((prev) => ({ ...prev, note: e.target.value }))}
                  rows={2}
                  className="resize-none"
                />
                <Input
                  type="url"
                  placeholder={t.wishlist.form.itemLinkPlaceholder}
                  value={draft.link}
                  onChange={(e) => setDraft((prev) => ({ ...prev, link: e.target.value }))}
                />
              </div>
            )}

            <Button type="button" variant="outline" className="w-full" onClick={addDraftItem} disabled={!draft.title.trim()}>
              <Plus className="mr-2 size-4" />
              {t.wishlist.wizard.addAnother}
            </Button>
          </div>
        </div>
      )}

      {step === 3 && created && (
        <div className="space-y-5">
          <div className="rounded-lg border bg-card p-4 text-center">
            <p className="font-medium">{created.name}</p>
            <p className="text-sm text-muted-foreground">{created.items.length} {t.wishlist.wizard.itemsAdded}</p>
          </div>
          <ShareCard shareLink={shareLink} wishlistName={created.name} />
          <Button className="w-full" onClick={() => router.push(`/${locale}/wishlists/${created.id}`)}>
            {t.wishlist.wizard.goToList}
          </Button>
        </div>
      )}

      {step < 3 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
          <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
            {step === 2 && (
              <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                {t.wishlist.wizard.back}
              </Button>
            )}
            <Button
              type="button"
              className="flex-1"
              disabled={submitting}
              onClick={step === 1 ? goStep1 : handleSubmit}
            >
              {submitting ? t.wishlist.form.creating : t.wishlist.wizard.continue}
            </Button>
          </div>
        </div>
      )}
    </PageShell>
  )
}
