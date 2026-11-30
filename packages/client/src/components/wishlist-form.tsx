'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useLocale, useTranslations } from '@/i18n/context'
import { wishlistsAPI, APIError } from '@/lib/api'
import { ITEM_TYPES, type ItemType } from '@/lib/item-types'
import { PageShell } from '@/components/page-shell'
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
type WishlistStatus = 'active' | 'fulfilled' | 'canceled'

export interface DraftItem {
  id: string
  title: string
  note: string
  link: string
  priority: string
  type?: ItemType | ''
  isClaimed?: boolean
  isNew?: boolean
}

export interface WishlistFormInitial {
  name: string
  description: string
  occasion: string
  expiresAt: string
  accessLevel: AccessLevel
  status: WishlistStatus
  items: DraftItem[]
}

interface WishlistFormProps {
  wishlistId: string
  initial: WishlistFormInitial
  onCancel: () => void
}

const newDraftItem = (): DraftItem => ({
  id: `new-${Math.random().toString(36).slice(2)}`,
  title: '',
  note: '',
  link: '',
  priority: '',
  type: '',
  isNew: true,
})

export function WishlistForm({ wishlistId, initial, onCancel }: WishlistFormProps) {
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations()

  const [name, setName] = useState(initial.name)
  const [description, setDescription] = useState(initial.description)
  const [occasion, setOccasion] = useState(initial.occasion)
  const [expiresAt, setExpiresAt] = useState(initial.expiresAt)
  const [accessLevel, setAccessLevel] = useState<AccessLevel>(initial.accessLevel)
  const [initialAccessLevel] = useState<AccessLevel>(initial.accessLevel)
  const [status, setStatus] = useState<WishlistStatus>(initial.status)
  const [password, setPassword] = useState('')
  const [items, setItems] = useState<DraftItem[]>(initial.items)
  const [originalItemIds] = useState(() => new Set(initial.items.filter((i) => !i.isNew).map((i) => i.id)))
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const filledItemsCount = items.filter((item) => item.title.trim()).length
  const showItemWarning = filledItemsCount > 20

  const addItem = () => setItems((prev) => [newDraftItem(), ...prev])

  const removeItem = (id: string) => {
    const item = items.find((i) => i.id === id)
    if (item?.isClaimed) {
      setError(t.wishlist.messages.cannotDeleteClaimed)
      return
    }
    if (items.length === 1) return
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const updateItem = (id: string, field: keyof DraftItem, value: string) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)))
  }

  const validate = () => {
    const trimmedName = name.trim()
    const trimmedDescription = description.trim()
    const trimmedPassword = password.trim()

    if (!trimmedName) return t.wishlist.form.validation.nameRequired
    if (trimmedName.length > 64) return t.wishlist.form.validation.nameMaxLength
    if (trimmedDescription.length > 256) return t.wishlist.form.validation.descriptionMaxLength

    const needsPassword = accessLevel !== 'public' && initialAccessLevel === 'public'
    if (needsPassword && !trimmedPassword) return t.wishlist.form.validation.passwordRequired

    const preparedItems = items.filter((item) => item.title.trim())
    if (!preparedItems.length) return t.wishlist.form.validation.itemsRequired

    for (const item of preparedItems) {
      if (item.title.trim().length > 128) return t.wishlist.form.validation.itemTitleMaxLength
      if (item.note.trim().length > 2048) return t.wishlist.form.validation.itemDescriptionMaxLength
    }

    return null
  }

  const syncItems = async (id: string) => {
    const currentIds = new Set(items.filter((i) => !i.isNew).map((i) => i.id))

    for (const originalId of originalItemIds) {
      if (!currentIds.has(originalId)) {
        await wishlistsAPI.deleteItem(id, originalId)
      }
    }

    for (const item of items.filter((i) => i.title.trim())) {
      const payload = {
        title: item.title.trim(),
        description: item.note.trim() || undefined,
        link: item.link.trim() || undefined,
        priority: item.priority || undefined,
        type: item.type || undefined,
      }

      if (item.isNew) {
        await wishlistsAPI.addItem(id, payload)
      } else {
        await wishlistsAPI.updateItem(id, item.id, payload)
      }
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)
    try {
      const trimmedPassword = password.trim()
      const metadata = {
        name: name.trim(),
        description: description.trim() || undefined,
        occasion: occasion || undefined,
        expiresAt: expiresAt || undefined,
        accessLevel,
        status,
        ...(trimmedPassword && { password: trimmedPassword }),
      }

      await wishlistsAPI.updateWishlist(wishlistId, metadata)
      await syncItems(wishlistId)
      toast.success(t.wishlist.messages.wishlistUpdated)
      router.push(`/${locale}/wishlists/${wishlistId}`)
    } catch (err) {
      setError(err instanceof APIError ? err.message : t.auth.somethingWentWrong)
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm(t.wishlist.messages.confirmDelete)) return

    setDeleting(true)
    try {
      await wishlistsAPI.deleteWishlist(wishlistId)
      toast.success(t.wishlist.messages.wishlistDeleted)
      router.push(`/${locale}/dashboard`)
    } catch (err) {
      toast.error(err instanceof APIError ? err.message : t.auth.somethingWentWrong)
    } finally {
      setDeleting(false)
    }
  }

  const accessOptions = [
    { value: 'public', title: t.wishlist.form.privacyAccess.public.title, description: t.wishlist.form.privacyAccess.public.description },
    { value: 'protected', title: t.wishlist.form.privacyAccess.protected.title, description: t.wishlist.form.privacyAccess.protected.description },
    { value: 'private', title: t.wishlist.form.privacyAccess.private.title, description: t.wishlist.form.privacyAccess.private.description },
  ] as const

  const occasionOptions = [
    { value: 'none', label: t.common.optional },
    { value: 'birthday', label: t.wishlist.form.occasions.birthday },
    { value: 'wedding', label: t.wishlist.form.occasions.wedding },
    { value: 'baby', label: t.wishlist.form.occasions.baby },
    { value: 'christmas', label: t.wishlist.form.occasions.christmas },
    { value: 'other', label: t.wishlist.form.occasions.other },
  ]

  const priorityOptions = [
    { value: 'none', label: t.common.optional },
    { value: 'MUST_HAVE', label: t.wishlist.priority.mustHave },
    { value: 'NICE_TO_HAVE', label: t.wishlist.priority.niceToHave },
    { value: 'IF_YOU_INSIST', label: t.wishlist.priority.ifYouInsist },
  ]

  const statusOptions = [
    { value: 'active', label: t.wishlist.statuses.active },
    { value: 'fulfilled', label: t.wishlist.statuses.fulfilled },
    { value: 'canceled', label: t.wishlist.statuses.canceled },
  ]

  return (
    <PageShell className="pb-28">
      <form id="wishlist-edit-form" onSubmit={handleSubmit} className="flex w-full flex-col gap-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{t.wishlist.editWishlist}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t.wishlist.form.basicInformation.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="destructive" size="sm" disabled={deleting} onClick={handleDelete}>
              {deleting ? t.common.loading : t.wishlist.deleteWishlist}
            </Button>
            <Button type="button" variant="ghost" onClick={onCancel}>
              {t.common.cancel}
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="name">{t.wishlist.form.wishlistName}</label>
              <Input id="name" maxLength={64} placeholder={t.wishlist.form.wishlistNamePlaceholder} value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="description">{t.wishlist.form.description}</label>
              <Textarea id="description" maxLength={256} placeholder={t.wishlist.form.descriptionPlaceholder} value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="resize-none" />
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

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="expires">
                {t.wishlist.form.expirationDate} <span className="text-muted-foreground">({t.common.optional})</span>
              </label>
              <Input id="expires" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
              <p className="text-xs text-muted-foreground">{t.wishlist.form.expirationDateHelper}</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">{t.wishlist.status}</label>
              <Select value={status} onValueChange={(v) => setStatus(v as WishlistStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3 rounded-lg border bg-card p-4">
              <div>
                <p className="text-sm font-medium">{t.wishlist.form.privacyAccess.title}</p>
                <p className="text-xs text-muted-foreground">{t.wishlist.form.privacyAccess.description}</p>
              </div>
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
                <div className="space-y-2 pt-2">
                  <label className="text-sm font-medium" htmlFor="password">{t.wishlist.form.password}</label>
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t.wishlist.form.passwordKeepCurrent} />
                  <p className="text-xs text-muted-foreground">{t.wishlist.form.passwordKeepCurrent}</p>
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
              <Button type="button" size="icon" variant="outline" onClick={addItem}>
                <Plus className="size-4" />
              </Button>
            </div>

            {showItemWarning && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm text-amber-800 dark:text-amber-100">
                {t.wishlist.form.validation.tooManyItems}
              </div>
            )}

            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="space-y-3 rounded-lg border bg-card p-4">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {ITEM_TYPES.map((tp) => (
                      <button
                        key={tp.value}
                        type="button"
                        disabled={item.isClaimed}
                        onClick={() => updateItem(item.id, 'type', item.type === tp.value ? '' : tp.value)}
                        className={cn(
                          'flex flex-col items-center gap-1 rounded-lg border p-2 text-xs transition disabled:opacity-50',
                          item.type === tp.value ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/40',
                        )}
                      >
                        <tp.icon className="size-4" />
                        {t.wishlist.itemTypes[tp.labelKey]}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <Input
                      placeholder={t.wishlist.form.itemTitlePlaceholder}
                      value={item.title}
                      maxLength={128}
                      disabled={item.isClaimed}
                      onChange={(e) => updateItem(item.id, 'title', e.target.value)}
                      className="font-medium"
                    />
                    {item.isClaimed && (
                      <p className="text-xs text-muted-foreground">{t.wishlist.claimed}</p>
                    )}
                  </div>

                  <Textarea
                    placeholder={t.wishlist.form.itemDescriptionPlaceholder}
                    value={item.note}
                    maxLength={2048}
                    onChange={(e) => updateItem(item.id, 'note', e.target.value)}
                    rows={2}
                    className="resize-none"
                  />

                  <div className="grid gap-3 sm:grid-cols-2">
                    <Select value={item.priority || 'none'} onValueChange={(v) => updateItem(item.id, 'priority', v === 'none' ? '' : v)}>
                      <SelectTrigger><SelectValue placeholder={t.wishlist.form.itemPriority} /></SelectTrigger>
                      <SelectContent>
                        {priorityOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input type="url" placeholder={t.wishlist.form.itemLinkPlaceholder} value={item.link} onChange={(e) => updateItem(item.id, 'link', e.target.value)} />
                  </div>

                  <div className="flex justify-end">
                    {items.length > 1 && !item.isClaimed && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(item.id)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-end gap-3 px-4 py-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <Button type="submit" form="wishlist-edit-form" disabled={submitting} className="w-full sm:w-auto sm:min-w-[140px]">
            {submitting ? t.wishlist.form.saving : t.common.save}
          </Button>
        </div>
      </div>
    </PageShell>
  )
}
