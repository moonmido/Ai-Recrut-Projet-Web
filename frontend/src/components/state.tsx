import * as React from 'react'
import { AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { toUserMessage } from '@/lib/errors'

/** Shared loading-adjacent states (Phase 8 audit): every route should render
 *  one of these instead of a blank page on empty/error outcomes. */

export function EmptyState({
  title,
  description,
  icon,
  children,
  className,
}: {
  title: string
  description?: string
  icon?: React.ReactNode
  /** Optional action node (e.g. a Button/Link). */
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-10 text-center shadow-sm',
        className,
      )}
    >
      {icon}
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? <p className="max-w-md text-sm text-muted-foreground">{description}</p> : null}
      {children}
    </div>
  )
}

export function ErrorState({
  title,
  error,
  message,
  onRetry,
  className,
}: {
  title: string
  error?: unknown
  message?: string
  /** When given, renders a "Try again" button (TanStack `reset` from errorComponent). */
  onRetry?: () => void
  className?: string
}) {
  const text = message ?? (error !== undefined ? toUserMessage(error) : 'Please try again in a moment.')
  return (
    <div className={cn('flex flex-col items-start gap-3', className)}>
      <AlertTriangle aria-hidden className="size-6 text-destructive" />
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p role="alert" className="max-w-xl text-muted-foreground">
        {text}
      </p>
      {onRetry ? (
        <Button type="button" variant="outline" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}
