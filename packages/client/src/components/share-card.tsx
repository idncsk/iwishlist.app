'use client'

import { useState } from 'react'
import { Copy, Facebook, Mail, MessageCircle, Twitter } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslations } from '@/i18n/context'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface ShareCardProps {
  shareLink: string
  wishlistName?: string
  className?: string
}

export function ShareCard({ shareLink, wishlistName, className }: ShareCardProps) {
  const t = useTranslations()
  const [copied, setCopied] = useState(false)

  const copyLink = async () => {
    if (!shareLink) return
    try {
      await navigator.clipboard.writeText(shareLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error(t.auth.somethingWentWrong)
    }
  }

  const shareTargets = shareLink
    ? [
        {
          id: 'email',
          label: t.wishlist.share.email,
          icon: Mail,
          href: `mailto:?subject=${encodeURIComponent(`${t.wishlist.share.emailSubject} ${wishlistName ?? ''}`)}&body=${encodeURIComponent(`${t.wishlist.share.emailBody}\n${shareLink}`)}`,
        },
        {
          id: 'facebook',
          label: t.wishlist.share.facebook,
          icon: Facebook,
          href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareLink)}`,
        },
        {
          id: 'twitter',
          label: t.wishlist.share.twitter,
          icon: Twitter,
          href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareLink)}&text=${encodeURIComponent(`${t.wishlist.share.message} ${shareLink}`)}`,
        },
        {
          id: 'whatsapp',
          label: t.wishlist.share.whatsapp,
          icon: MessageCircle,
          href: `https://wa.me/?text=${encodeURIComponent(`${t.wishlist.share.message} ${shareLink}`)}`,
        },
      ]
    : []

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-base">{t.wishlist.share.title}</CardTitle>
        <CardDescription>{t.wishlist.share.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <Button variant="outline" size="sm" className="w-full justify-start" onClick={copyLink} disabled={!shareLink}>
          <Copy className="mr-2 size-4" />
          {copied ? t.common.copied : t.common.copy}
        </Button>
        {shareTargets.map((target) => (
          <Button key={target.id} asChild variant="outline" size="sm" className="w-full justify-start">
            <a href={target.href} target="_blank" rel="noreferrer">
              <target.icon className="mr-2 size-4" />
              {target.label}
            </a>
          </Button>
        ))}
        {shareLink && (
          <div className="mt-4 rounded-lg border bg-muted/30 p-3 text-center">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(shareLink)}`}
              alt={t.wishlist.share.qrCode}
              className="mx-auto size-36"
            />
            <p className="mt-2 text-xs text-muted-foreground">{t.wishlist.share.qrHint}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
