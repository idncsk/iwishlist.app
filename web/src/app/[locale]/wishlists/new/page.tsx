"use client"

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { Plus, Trash2, Calendar, Link as LinkIcon } from 'lucide-react'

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
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-gray-600">Loading...</div>
    </div>
  }

  if (status === 'unauthenticated') {
    router.push('/auth/signin')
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
      newErrors.name = 'Wishlist name is required'
    } else if (formData.name.length > 256) {
      newErrors.name = 'Name must be 256 characters or less'
    }

    if (formData.description.length > 256) {
      newErrors.description = 'Description must be 256 characters or less'
    }

    if ((formData.accessLevel === 'protected' || formData.accessLevel === 'private') && !formData.password.trim()) {
      newErrors.password = 'Password is required for protected and private lists'
    }

    // Validate items
    const validItems = items.filter(item => item.title.trim())
    if (validItems.length === 0) {
      newErrors.items = 'At least one item with a title is required'
    }

    items.forEach((item, index) => {
      if (item.title.trim() && item.title.length > 128) {
        newErrors[`item_${item.id}_title`] = 'Item title must be 128 characters or less'
      }
      if (item.description.length > 2048) {
        newErrors[`item_${item.id}_description`] = 'Item description must be 2048 characters or less'
      }
    })

    if (validItems.length > 20) {
      newErrors.items = 'We recommend keeping your list to 20 items or fewer for the best experience'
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
      router.push(`/wishlists/${wishlist.id}`)
    } catch (error) {
      console.error('Error creating wishlist:', error)
      setErrors({ submit: error instanceof Error ? error.message : 'Failed to create wishlist' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.back()}
            className="text-gray-600 hover:text-gray-900 mb-4 flex items-center text-sm font-medium"
          >
            ← Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Create New Wishlist</h1>
          <p className="text-gray-600 mt-2">
            Create a list of items you'd love to receive, then share it with friends and family.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                  Wishlist Name *
                </label>
                <input
                  type="text"
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Sarah's Birthday Wishlist"
                  maxLength={256}
                />
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  id="description"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Optional: Add context about the occasion or preferences..."
                  maxLength={256}
                />
                {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
              </div>

              <div>
                <label htmlFor="expirationDate" className="block text-sm font-medium text-gray-700">
                  Expiration Date
                </label>
                <div className="mt-1 relative">
                  <input
                    type="date"
                    id="expirationDate"
                    value={formData.expirationDate}
                    onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                    className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 pr-10"
                  />
                  <Calendar className="absolute right-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
                </div>
                <p className="mt-1 text-sm text-gray-500">Optional: When should this list expire?</p>
              </div>
            </div>
          </div>

          {/* Privacy Settings */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-4">Privacy & Access</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Who can access this list?
                </label>
                <div className="space-y-3">
                  <label className="flex items-start">
                    <input
                      type="radio"
                      name="accessLevel"
                      value="public"
                      checked={formData.accessLevel === 'public'}
                      onChange={(e) => setFormData({ ...formData, accessLevel: e.target.value as any })}
                      className="mt-0.5 h-4 w-4 text-blue-600 border-gray-300"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900">Public</div>
                      <div className="text-sm text-gray-500">Anyone with the link can view and reserve items</div>
                    </div>
                  </label>

                  <label className="flex items-start">
                    <input
                      type="radio"
                      name="accessLevel"
                      value="protected"
                      checked={formData.accessLevel === 'protected'}
                      onChange={(e) => setFormData({ ...formData, accessLevel: e.target.value as any })}
                      className="mt-0.5 h-4 w-4 text-blue-600 border-gray-300"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900">Protected</div>
                      <div className="text-sm text-gray-500">Anyone can view, but password required to reserve items</div>
                    </div>
                  </label>

                  <label className="flex items-start">
                    <input
                      type="radio"
                      name="accessLevel"
                      value="private"
                      checked={formData.accessLevel === 'private'}
                      onChange={(e) => setFormData({ ...formData, accessLevel: e.target.value as any })}
                      className="mt-0.5 h-4 w-4 text-blue-600 border-gray-300"
                    />
                    <div className="ml-3">
                      <div className="text-sm font-medium text-gray-900">Private</div>
                      <div className="text-sm text-gray-500">Password required to view and reserve items</div>
                    </div>
                  </label>
                </div>
              </div>

              {(formData.accessLevel === 'protected' || formData.accessLevel === 'private') && (
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                    Password *
                  </label>
                  <input
                    type="password"
                    id="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter a password for this list"
                  />
                  {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
                </div>
              )}
            </div>
          </div>

          {/* Items */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-gray-900">Wishlist Items</h2>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-blue-700 bg-blue-100 hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Item
              </button>
            </div>

            {errors.items && <p className="mb-4 text-sm text-red-600">{errors.items}</p>}

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      #
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Title *
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Priority
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Link
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {items.map((item, index) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                        {index + 1}
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => updateItem(item.id, 'title', e.target.value)}
                          className="block w-full min-w-[200px] px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                          placeholder="What would you like to receive?"
                          maxLength={128}
                        />
                        {errors[`item_${item.id}_title`] && (
                          <p className="mt-1 text-xs text-red-600">{errors[`item_${item.id}_title`]}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <textarea
                          rows={2}
                          value={item.description}
                          onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                          className="block w-full min-w-[250px] px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                          placeholder="Details, preferences, notes..."
                          maxLength={2048}
                        />
                        {errors[`item_${item.id}_description`] && (
                          <p className="mt-1 text-xs text-red-600">{errors[`item_${item.id}_description`]}</p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={item.priority}
                          onChange={(e) => updateItem(item.id, 'priority', e.target.value)}
                          className="block w-full min-w-[140px] px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
                        >
                          <option value="">Select...</option>
                          <option value="MUST_HAVE">Must have</option>
                          <option value="NICE_TO_HAVE">Nice to have</option>
                          <option value="IF_YOU_INSIST">If you insist</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <div className="relative">
                          <input
                            type="url"
                            value={item.link}
                            onChange={(e) => updateItem(item.id, 'link', e.target.value)}
                            className="block w-full min-w-[200px] px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm pr-8"
                            placeholder="https://..."
                          />
                          <LinkIcon className="absolute right-2 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="text-red-600 hover:text-red-800 p-1"
                            title="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {items.filter(item => item.title.trim()).length > 15 && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                <p className="text-sm text-yellow-800">
                  💡 Consider keeping your list to 10-15 items for the best experience.
                  Too many options can be overwhelming for gift-givers!
                </p>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Creating...' : 'Create Wishlist'}
            </button>
          </div>

          {errors.submit && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-800">{errors.submit}</p>
            </div>
          )}
        </form>
      </div>
    </div>
  )
}
