"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Plus, Trash2, Calendar, Link as LinkIcon, ArrowLeft } from 'lucide-react'
import { useTranslations, useLocale } from '@/i18n/context'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

interface WishlistItem {
  id: string
  title: string
  description: string
  priority: 'MUST_HAVE' | 'NICE_TO_HAVE' | 'IF_YOU_INSIST' | ''
  link: string
}

export default function NewWishlistPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const t = useTranslations()
  const locale = useLocale()
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    expirationDate: '',
    accessLevel: 'public' as 'public' | 'protected' | 'private',
    password: ''
  })

  const [items, setItems] = useState<WishlistItem[]>([
    { id: '1', title: '', description: '', priority: '', link: '' }
  ])

  // Redirect if not authenticated
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    router.push(`/${locale}/auth/signin`)
    return null
  }

  const addItem = () => {
    const newItem: WishlistItem = {
      id: Date.now().toString(),
      title: '',
      description: '',
      priority: '',
      link: ''
    }
    setItems([newItem, ...items]) // Add to top
  }

  const removeItem = (id: string) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id))
    }
  }

  const updateItem = (id: string, field: keyof WishlistItem, value: string) => {
    setItems(items.map(item =>
      item.id === id ? { ...item, [field]: value } : item
    ))
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.name.trim()) {
      newErrors.name = t.wishlist.form.validation.nameRequired
    } else if (formData.name.length > 256) {
      newErrors.name = t.wishlist.form.validation.nameMaxLength
    }

    if (formData.description.length > 256) {
      newErrors.description = t.wishlist.form.validation.descriptionMaxLength
    }

    if ((formData.accessLevel === 'protected' || formData.accessLevel === 'private') && !formData.password.trim()) {
      newErrors.password = t.wishlist.form.validation.passwordRequired
    }

    // Validate items
    const validItems = items.filter(item => item.title.trim())
    if (validItems.length === 0) {
      newErrors.items = t.wishlist.form.validation.itemsRequired
    }

    items.forEach((item) => {
      if (item.title.trim() && item.title.length > 128) {
        newErrors[`item_${item.id}_title`] = t.wishlist.form.validation.itemTitleMaxLength
      }
      if (item.description.length > 2048) {
        newErrors[`item_${item.id}_description`] = t.wishlist.form.validation.itemDescriptionMaxLength
      }
    })

    if (validItems.length > 20) {
      newErrors.items = t.wishlist.form.validation.tooManyItems
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      const validItems = items.filter(item => item.title.trim()).map(item => ({
        title: item.title.trim(),
        description: item.description.trim(),
        priority: item.priority || null,
        link: item.link.trim() || null
      }))

      const response = await fetch('/api/wishlists', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim() || null,
          expirationDate: formData.expirationDate || null,
          accessLevel: formData.accessLevel,
          password: (formData.accessLevel === 'protected' || formData.accessLevel === 'private')
            ? formData.password : null,
          items: validItems
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create wishlist')
      }

      const wishlist = await response.json()
      router.push(`/${locale}/wishlists/${wishlist.id}`)
    } catch (error) {
      setErrors({
        submit: error instanceof Error ? error.message : 'Something went wrong. Please try again.'
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push(`/${locale}/dashboard`)}
                className="mr-4"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                Back to Dashboard
              </Button>
              <h1 className="text-xl font-semibold text-foreground">
                Create New Wishlist
              </h1>
            </div>

            <div className="flex items-center space-x-4">
              <ThemeToggle />
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>{t.wishlist.form.basicInformation.title}</CardTitle>
              <CardDescription>
                {t.wishlist.form.basicInformation.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">{t.wishlist.form.wishlistName} *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder={t.wishlist.form.wishlistNamePlaceholder}
                  maxLength={256}
                />
                {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{t.wishlist.form.description}</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder={t.wishlist.form.descriptionPlaceholder}
                  maxLength={256}
                  rows={3}
                />
                {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="expirationDate">{t.wishlist.form.expirationDate}</Label>
                <div className="relative">
                  <Input
                    type="date"
                    id="expirationDate"
                    value={formData.expirationDate}
                    onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                  />
                  <Calendar className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                </div>
                <p className="text-sm text-muted-foreground">{t.wishlist.form.expirationDateHelper}</p>
              </div>
            </CardContent>
          </Card>

          {/* Privacy Settings */}
          <Card>
            <CardHeader>
              <CardTitle>{t.wishlist.form.privacyAccess.title}</CardTitle>
              <CardDescription>
                {t.wishlist.form.privacyAccess.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label>{t.wishlist.form.privacyAccess.whoCanAccess}</Label>
                <RadioGroup
                  value={formData.accessLevel}
                  onValueChange={(value) => setFormData({ ...formData, accessLevel: value as any })}
                  className="space-y-4"
                >
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem value="public" id="public" className="mt-1" />
                    <div className="space-y-1">
                      <Label htmlFor="public" className="font-medium">{t.wishlist.form.privacyAccess.public.title}</Label>
                      <p className="text-sm text-muted-foreground">{t.wishlist.form.privacyAccess.public.description}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem value="protected" id="protected" className="mt-1" />
                    <div className="space-y-1">
                      <Label htmlFor="protected" className="font-medium">{t.wishlist.form.privacyAccess.protected.title}</Label>
                      <p className="text-sm text-muted-foreground">{t.wishlist.form.privacyAccess.protected.description}</p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem value="private" id="private" className="mt-1" />
                    <div className="space-y-1">
                      <Label htmlFor="private" className="font-medium">{t.wishlist.form.privacyAccess.private.title}</Label>
                      <p className="text-sm text-muted-foreground">{t.wishlist.form.privacyAccess.private.description}</p>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              {(formData.accessLevel === 'protected' || formData.accessLevel === 'private') && (
                <div className="space-y-2">
                  <Label htmlFor="password">{t.wishlist.form.password} *</Label>
                  <Input
                    type="password"
                    id="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Enter a password"
                  />
                  {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Wishlist Items */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{t.wishlist.form.wishlistItems.title}</CardTitle>
                  <CardDescription>
                    {t.wishlist.form.wishlistItems.description}
                  </CardDescription>
                </div>
                <Button type="button" onClick={addItem} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  {t.wishlist.form.addItem}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {errors.items && (
                <div className="mb-4 p-3 bg-destructive/15 border border-destructive/20 text-destructive rounded-md text-sm">
                  {errors.items}
                </div>
              )}

              <div className="space-y-6">
                {items.map((item, index) => (
                  <Card key={item.id} className="p-4">
                    <div className="flex items-start justify-between mb-4">
                      <h4 className="font-medium">Item #{items.length - index}</h4>
                      {items.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor={`title-${item.id}`}>{t.wishlist.form.itemTitle} *</Label>
                        <Input
                          id={`title-${item.id}`}
                          value={item.title}
                          onChange={(e) => updateItem(item.id, 'title', e.target.value)}
                          placeholder={t.wishlist.form.itemTitlePlaceholder}
                          maxLength={128}
                        />
                        {errors[`item_${item.id}_title`] && (
                          <p className="text-sm text-destructive">{errors[`item_${item.id}_title`]}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`priority-${item.id}`}>{t.wishlist.form.itemPriority}</Label>
                        <Select
                          value={item.priority}
                          onValueChange={(value) => updateItem(item.id, 'priority', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder={t.wishlist.form.itemPriorityHelper} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="MUST_HAVE">{t.wishlist.priority.mustHave}</SelectItem>
                            <SelectItem value="NICE_TO_HAVE">{t.wishlist.priority.niceToHave}</SelectItem>
                            <SelectItem value="IF_YOU_INSIST">{t.wishlist.priority.ifYouInsist}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor={`description-${item.id}`}>{t.wishlist.form.itemDescription}</Label>
                        <Textarea
                          id={`description-${item.id}`}
                          value={item.description}
                          onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                          placeholder={t.wishlist.form.itemDescriptionPlaceholder}
                          maxLength={2048}
                          rows={2}
                        />
                        {errors[`item_${item.id}_description`] && (
                          <p className="text-sm text-destructive">{errors[`item_${item.id}_description`]}</p>
                        )}
                      </div>

                      <div className="space-y-2 md:col-span-2">
                        <Label htmlFor={`link-${item.id}`}>{t.wishlist.form.itemLink}</Label>
                        <div className="relative">
                          <Input
                            id={`link-${item.id}`}
                            value={item.link}
                            onChange={(e) => updateItem(item.id, 'link', e.target.value)}
                            placeholder={t.wishlist.form.itemLinkPlaceholder}
                            type="url"
                          />
                          <LinkIcon className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Submit */}
          <div className="flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(`/${locale}/dashboard`)}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? t.wishlist.form.creating : t.wishlist.form.createWishlist}
            </Button>
          </div>

          {errors.submit && (
            <div className="p-3 bg-destructive/15 border border-destructive/20 text-destructive rounded-md text-sm">
              {errors.submit}
            </div>
          )}
        </form>
      </main>
    </div>
  )
}
