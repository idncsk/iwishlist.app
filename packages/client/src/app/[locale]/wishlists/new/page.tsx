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

  // Add item to top
  const addItem = () =>
    setItems((prev) => [{ id: Math.random().toString(36).slice(2), title: '', note: '', link: '' }, ...prev])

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
    <div className="min-h-screen px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex w-full max-w-4xl flex-col gap-8"
      >
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">iwishlist</p>
              <h1 className="mt-2 text-3xl font-light tracking-tight text-foreground">{t.wishlist.form.createWishlist}</h1>
            </div>

            <div className="flex items-center gap-2">
                 <Button
                    type="button"
                    variant="ghost"
                    onClick={() => router.push(`/${locale}/dashboard`)}
                  >
                    {t.common.cancel}
                  </Button>
                  <Button type="submit" disabled={submitting} className="min-w-[120px]">
                    {submitting ? t.wishlist.form.creating : t.common.create}
                  </Button>
            </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
            {/* Left Column: Metadata */}
            <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground" htmlFor="name">
                    {t.wishlist.form.wishlistName}
                  </label>
                  <Input
                    id="name"
                    placeholder={t.wishlist.form.wishlistNamePlaceholder}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="bg-white/50"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground" htmlFor="description">
                    {t.wishlist.form.description}
                  </label>
                  <Textarea
                    id="description"
                    placeholder={t.wishlist.form.descriptionPlaceholder}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={4}
                    className="bg-white/50 resize-none"
                  />
                </div>
            </div>

            {/* Right Column: Items */}
            <div className="space-y-4">
                 <div className="flex items-center justify-between">
                    <h2 className="text-lg font-medium">{t.wishlist.form.wishlistItems.title}</h2>
                    <Button
                        type="button"
                        size="icon"
                        className="rounded-full h-10 w-10 shadow-sm"
                        onClick={addItem}
                    >
                      <Plus className="h-6 w-6" />
                    </Button>
                  </div>

                  {error && (
                    <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                        {error}
                    </div>
                  )}

                  <div className="space-y-2">
                    {/* Table Header */}
                    <div className="hidden grid-cols-12 gap-4 px-4 py-2 text-xs font-medium text-muted-foreground md:grid">
                        <div className="col-span-4">{t.wishlist.form.itemTitle}</div>
                        <div className="col-span-4">{t.wishlist.form.itemDescription}</div>
                        <div className="col-span-3">{t.wishlist.form.itemLink}</div>
                        <div className="col-span-1 text-center">Action</div>
                    </div>

                    {items.map((item) => (
                      <div key={item.id} className="group relative grid grid-cols-1 gap-3 rounded-xl border border-border bg-white/60 p-3 shadow-sm transition-all hover:shadow-md md:grid-cols-12 md:gap-4 md:items-start">

                        <div className="md:col-span-4">
                           <Input
                            placeholder={t.wishlist.form.itemTitlePlaceholder}
                            value={item.title}
                            onChange={(event) => updateItem(item.id, 'title', event.target.value)}
                            className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/50 font-medium"
                          />
                        </div>

                         <div className="md:col-span-4">
                           <Textarea
                             placeholder={t.wishlist.form.itemDescriptionPlaceholder}
                             value={item.note}
                             onChange={(event) => updateItem(item.id, 'note', event.target.value)}
                             rows={1}
                             className="min-h-[2.5rem] resize-none border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/50 text-sm"
                           />
                         </div>

                         <div className="md:col-span-3">
                            <Input
                                placeholder="https://..."
                                value={item.link}
                                onChange={(event) => updateItem(item.id, 'link', event.target.value)}
                                className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/50 text-sm text-blue-600"
                            />
                         </div>

                         <div className="absolute right-2 top-2 md:relative md:right-auto md:top-auto md:col-span-1 md:flex md:justify-center">
                            {items.length > 1 && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    type="button"
                                    onClick={() => removeItem(item.id)}
                                    className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                                >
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
    </div>
  )
}
