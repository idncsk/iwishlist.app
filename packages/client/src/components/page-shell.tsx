import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface PageShellProps {
  children: ReactNode
  className?: string
  width?: 'sm' | 'md' | 'lg'
}

const widths = {
  sm: 'max-w-md',
  md: 'max-w-3xl',
  lg: 'max-w-5xl',
}

export function PageShell({ children, className, width = 'lg' }: PageShellProps) {
  return (
    <div className={cn('mx-auto w-full px-4 py-8 sm:py-10', widths[width], className)}>
      {children}
    </div>
  )
}
