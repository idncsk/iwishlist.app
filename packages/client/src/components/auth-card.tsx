import type { ReactNode } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface AuthCardProps {
  title: string
  subtitle: ReactNode
  children: ReactNode
  backHref: string
  backLabel: string
}

export function AuthCard({ title, subtitle, children, backHref, backLabel }: AuthCardProps) {
  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader className="text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">darujmi.sk</p>
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>{subtitle}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {children}
          <div className="text-center text-sm">
            <Link href={backHref} className="text-primary hover:underline">
              {backLabel}
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
