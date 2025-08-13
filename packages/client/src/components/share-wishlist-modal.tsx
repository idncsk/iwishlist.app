"use client"

import { useState } from 'react'
import { X, Mail, Copy, Check, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'

interface ShareWishlistModalProps {
  isOpen: boolean
  onClose: () => void
  wishlistId: string
  wishlistName: string
  shareUrl: string
  locale: string
}

export function ShareWishlistModal({
  isOpen,
  onClose,
  wishlistId,
  wishlistName,
  shareUrl,
  locale
}: ShareWishlistModalProps) {
  const [emails, setEmails] = useState<string[]>([''])
  const [message, setMessage] = useState('')
  const [isSharing, setIsSharing] = useState(false)
  const [shareSuccess, setShareSuccess] = useState(false)
  const [copySuccess, setCopySuccess] = useState(false)
  const [error, setError] = useState('')

  if (!isOpen) return null

  const addEmailField = () => {
    if (emails.length < 10) {
      setEmails([...emails, ''])
    }
  }

  const removeEmailField = (index: number) => {
    if (emails.length > 1) {
      setEmails(emails.filter((_, i) => i !== index))
    }
  }

  const updateEmail = (index: number, value: string) => {
    const newEmails = [...emails]
    newEmails[index] = value
    setEmails(newEmails)
  }

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopySuccess(true)
      setTimeout(() => setCopySuccess(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const handleShareViaEmail = async () => {
    setError('')
    setIsSharing(true)

    try {
      // Filter out empty emails and validate
      const validEmails = emails.filter(email => email.trim() !== '')
      
      if (validEmails.length === 0) {
        setError('Please enter at least one email address')
        setIsSharing(false)
        return
      }

      const response = await fetch(`/api/wishlists/${wishlistId}/share`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          emails: validEmails,
          message: message.trim(),
          locale
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Failed to share wishlist')
        return
      }

      setShareSuccess(true)
      setTimeout(() => {
        setShareSuccess(false)
        onClose()
      }, 2000)

    } catch (err) {
      console.error('Share error:', err)
      setError('Failed to share wishlist')
    } finally {
      setIsSharing(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Share Wishlist</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Quick Copy Link */}
          <div>
            <Label className="text-sm font-medium text-gray-700">Share Link</Label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 block w-full rounded-l-md border-gray-300 bg-gray-50 text-sm text-gray-500"
              />
              <button
                onClick={handleCopyLink}
                className="inline-flex items-center px-3 py-2 border border-l-0 border-gray-300 bg-gray-50 text-gray-500 text-sm rounded-r-md hover:bg-gray-100"
              >
                {copySuccess ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">
              Anyone with this link can view your wishlist
            </p>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">or send via email</span>
            </div>
          </div>

          {/* Email Sharing */}
          <div>
            <Label className="text-sm font-medium text-gray-700">Email Addresses</Label>
            <div className="mt-2 space-y-2">
              {emails.map((email, index) => (
                <div key={index} className="flex space-x-2">
                  <Input
                    type="email"
                    placeholder="Enter email address"
                    value={email}
                    onChange={(e) => updateEmail(index, e.target.value)}
                    className="flex-1"
                  />
                  {emails.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => removeEmailField(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
            
            {emails.length < 10 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addEmailField}
                className="mt-2"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Email
              </Button>
            )}
          </div>

          {/* Personal Message */}
          <div>
            <Label className="text-sm font-medium text-gray-700">Personal Message (Optional)</Label>
            <Textarea
              placeholder="Add a personal note..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={500}
              className="mt-1"
              rows={3}
            />
            <p className="mt-1 text-xs text-gray-500">
              {message.length}/500 characters
            </p>
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
              {error}
            </div>
          )}

          {shareSuccess && (
            <div className="text-sm text-green-600 bg-green-50 p-3 rounded-md">
              Wishlist shared successfully!
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-3 p-6 border-t bg-gray-50">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleShareViaEmail}
            disabled={isSharing || shareSuccess}
            className="min-w-[100px]"
          >
            {isSharing ? (
              'Sharing...'
            ) : shareSuccess ? (
              <><Check className="h-4 w-4 mr-1" /> Shared</>
            ) : (
              <><Mail className="h-4 w-4 mr-1" /> Send Email</>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}