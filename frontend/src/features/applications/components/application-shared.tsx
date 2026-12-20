import * as React from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  applicationStatusLabel,
  applicationStatusVariant,
  canWithdraw,
  formatAppliedAt,
  recruiterNextStatuses,
} from '@/features/applications/format'
import type { ApplicationResponse, ApplicationStatus, StatusHistoryResponse } from '@/features/applications/types'
import { updateApplicationStatusFn, withdrawApplicationFn } from '@/lib/applications.functions'

export function ApplicationStatusBadge({ status }: { status: string }) {
  return <Badge variant={applicationStatusVariant(status)}>{applicationStatusLabel(status)}</Badge>
}

export function AiMatchSummary({ application }: { application: ApplicationResponse }) {
  const { aiMatchScore, aiMatchStatus, aiMatchSummary } = application
  if (aiMatchScore == null && aiMatchStatus !== 'COMPLETED') {
    return (
      <p className="text-sm text-muted-foreground">
        {aiMatchStatus === 'UNAVAILABLE'
          ? 'AI match is currently unavailable. This does not affect your application.'
          : aiMatchStatus === 'PENDING'
            ? 'AI match is pending.'
            : 'No AI match recorded for this application.'}
      </p>
    )
  }
  const score = Math.min(100, Math.max(0, aiMatchScore ?? 0))
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">AI match score</span>
        <span className="font-medium">{aiMatchScore ?? '—'}/100</span>
      </div>
      <Progress value={score} aria-label={`AI match score ${score} of 100`} />
      {aiMatchSummary ? <p className="text-sm whitespace-pre-wrap text-muted-foreground">{aiMatchSummary}</p> : null}
      <p className="text-xs text-muted-foreground">AI scores are decision support only; hiring decisions are made by people.</p>
    </div>
  )
}

/** Candidate withdraw: only legal transition for candidates. The backend
 *  state machine (422 on illegal transitions) remains the authority. */
export function WithdrawButton({
  application,
  onChanged,
}: {
  application: ApplicationResponse
  onChanged: () => void | Promise<void>
}) {
  const [withdrawing, setWithdrawing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  if (!canWithdraw(application.status)) return null

  const confirm = async () => {
    setError(null)
    setWithdrawing(true)
    try {
      const result = await withdrawApplicationFn({ data: { applicationId: application.id, status: 'WITHDRAWN' } })
      if (!result.ok) {
        const base = result.details.length > 0 ? result.details.join('. ') : result.message
        const message =
          result.status === 422
            ? `${base} This application can no longer be withdrawn.`
            : base
        setError(message)
        toast.error(message)
        return
      }
      toast.success('Application withdrawn')
      await onChanged()
    } catch {
      const message = 'Could not withdraw this application. Please try again.'
      setError(message)
      toast.error(message)
    } finally {
      setWithdrawing(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" disabled={withdrawing}>
            {withdrawing ? (
              <>
                <Loader2 aria-hidden className="animate-spin" /> Withdrawing…
              </>
            ) : (
              'Withdraw application'
            )}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw this application?</AlertDialogTitle>
            <AlertDialogDescription>
              This withdraws your application and is recorded in its history. You may not be able to re-apply to this
              job afterwards.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={withdrawing}>Keep application</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); void confirm() }} disabled={withdrawing}>
              {withdrawing ? 'Withdrawing…' : 'Withdraw'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Recruiter status change: options are driven by the state machine for the
 *  current status (terminal statuses offer none). The backend re-enforces
 *  it — a 422 (e.g. status changed meanwhile) is surfaced verbatim. */
export function StatusChangeControl({
  application,
  onChanged,
}: {
  application: ApplicationResponse
  onChanged: () => void | Promise<void>
}) {
  const nextStatuses = recruiterNextStatuses(application.status)
  const [target, setTarget] = React.useState<ApplicationStatus | ''>('')
  const [note, setNote] = React.useState('')
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  if (nextStatuses.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        This application is {applicationStatusLabel(application.status).toLowerCase()} — no further status changes are
        possible.
      </p>
    )
  }

  const submit = async () => {
    if (!target) return
    setError(null)
    setSubmitting(true)
    try {
      const result = await updateApplicationStatusFn({
        data: { applicationId: application.id, status: target, note: note.trim() || undefined },
      })
      if (!result.ok) {
        const base = result.details.length > 0 ? result.details.join('. ') : result.message
        const message =
          result.status === 422
            ? `${base} The status may have changed — the page has been refreshed.`
            : base
        setError(message)
        toast.error(message)
        if (result.status === 422) await onChanged()
        return
      }
      toast.success(`Application moved to ${applicationStatusLabel(target)}`)
      setTarget('')
      setNote('')
      await onChanged()
    } catch {
      const message = 'Could not update this application. Please try again.'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-2">
          <Label htmlFor={`status-target-${application.id}`}>Move to</Label>
          <Select value={target || undefined} onValueChange={(v) => setTarget(v as ApplicationStatus)} disabled={submitting}>
            <SelectTrigger id={`status-target-${application.id}`}>
              <SelectValue placeholder="Choose next status" />
            </SelectTrigger>
            <SelectContent>
              {nextStatuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {applicationStatusLabel(status)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => void submit()} disabled={!target || submitting}>
          {submitting ? (
            <>
              <Loader2 aria-hidden className="animate-spin" /> Updating…
            </>
          ) : (
            'Update status'
          )}
        </Button>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`status-note-${application.id}`}>Note (optional)</Label>
        <Textarea
          id={`status-note-${application.id}`}
          rows={2}
          maxLength={500}
          placeholder="Recorded in the status history"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={submitting}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function ApplicationHistoryTimeline({ history }: { history: StatusHistoryResponse[] }) {
  if (history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Status history</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No status changes recorded yet.</p>
        </CardContent>
      </Card>
    )
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status history</CardTitle>
        <CardDescription>Every status change, newest first.</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-0">
          {history.map((entry, index) => (
            <li key={entry.id} className="relative flex gap-3 pb-5 last:pb-0">
              {index < history.length - 1 ? <span aria-hidden className="absolute top-4 left-[5px] h-full w-px bg-border" /> : null}
              <span aria-hidden className="relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-primary bg-background" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {entry.oldStatus ? (
                    <>
                      <span className="text-muted-foreground">{applicationStatusLabel(entry.oldStatus)}</span>
                      <span aria-hidden>→</span>
                    </>
                  ) : null}
                  {applicationStatusLabel(entry.newStatus)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatAppliedAt(entry.changedAt) ?? entry.changedAt}
                </p>
                {entry.note ? <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{entry.note}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
