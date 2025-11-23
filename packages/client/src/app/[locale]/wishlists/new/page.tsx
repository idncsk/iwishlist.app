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

// ===== Types =====
interface DraftItem {
  id: string
  title: string
  note: string
  link: string
}

// ===== Component =====
export default function NewWishlistPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations()

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [items, setItems] = useState<DraftItem[]>([{ id: '1', title: '', note: '', link: '' }])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        {t.common.loading}
      </div>
    )
  }

  if (!user) {
    router.push(`/${locale}/auth/signin`)
    return null
  }

  const addItem = () =>
    setItems((prev) => [...prev, { id: Math.random().toString(36).slice(2), title: '', note: '', link: '' }])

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

    if (!name.trim()) {
      setError(t.wishlist.form.validation.nameRequired)
      return
    }

    const preparedItems = items
      .filter((item) => item.title.trim())
      .map((item) => ({
        title: item.title.trim(),
        description: item.note.trim() || undefined,
        link: item.link.trim() || undefined,
      }))

    if (!preparedItems.length) {
      setError(t.wishlist.form.validation.itemsRequired)
      return
    }

    setSubmitting(true)
    try {
      const wishlist = await wishlistsAPI.createWishlist({
        name: name.trim(),
        description: description.trim() || undefined,
        accessLevel: 'public',
        items: preparedItems,
      })
      router.push(`/${locale}/wishlists/${wishlist.id}`)
    } catch (err) {
      console.error(err)
      setError('Unable to save your list. Try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-white/80 to-transparent px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-3xl flex-col gap-8 rounded-3xl bg-white/80 p-8 shadow-sm"
      >
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">darujmi</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">{t.wishlist.form.createWishlist}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Keep it short, keep it bright.</p>
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium text-foreground" htmlFor="name">
            {t.wishlist.form.wishlistName}
          </label>
          <Input
            id="name"
            placeholder="Birthday wishes, baby list..."
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <div className="space-y-3">
          <label className="text-sm font-medium text-foreground" htmlFor="description">
            {t.wishlist.form.description}
          </label>
          <Textarea
            id="description"
            placeholder={t.wishlist.form.descriptionPlaceholder}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-foreground">{t.wishlist.form.wishlistItems.title}</span>
            <Button type="button" size="sm" onClick={addItem}>
              <Plus className="mr-2 size-4" />
              {t.wishlist.form.addItem}
            </Button>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div key={item.id} className="rounded-2xl border border-border bg-white/70 p-4">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Item #{index + 1}</span>
                  {items.length > 1 && (
                    <Button variant="ghost" size="icon" type="button" onClick={() => removeItem(item.id)}>
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
                <div className="mt-4 space-y-3">
                  <Input
                    placeholder={t.wishlist.form.itemTitlePlaceholder}
                    value={item.title}
                    onChange={(event) => updateItem(item.id, 'title', event.target.value)}
                  />
                  <Textarea
                    placeholder={t.wishlist.form.itemDescriptionPlaceholder}
                    value={item.note}
                    onChange={(event) => updateItem(item.id, 'note', event.target.value)}
                    rows={2}
                  />
                  <Input
                    placeholder={t.wishlist.form.itemLinkPlaceholder}
                    value={item.link}
                    onChange={(event) => updateItem(item.id, 'link', event.target.value)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(`/${locale}/dashboard`)}
            className="sm:w-auto"
          >
            {t.common.cancel}
          </Button>
          <Button type="submit" disabled={submitting} className="sm:w-auto">
            {submitting ? t.wishlist.form.creating : t.wishlist.form.createWishlist}
          </Button>
        </div>
      </form>
    </div>
  )
}
