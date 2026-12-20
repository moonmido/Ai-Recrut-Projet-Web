import * as React from 'react'
import { Link } from '@tanstack/react-router'
import { CheckCircle2, ClipboardList, Eye, Loader2, Trash2, XCircle } from 'lucide-react'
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
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { ModerationAction } from '@/features/admin/types'
import { formatDate, formatSalary, humanizeEnum, jobStatusLabel, jobStatusVariant } from '@/features/jobs/format'
import type { JobResponse } from '@/features/jobs/types'
import { moderateJobFn } from '@/lib/admin.functions'
import { deleteJobFn } from '@/lib/jobs.functions'

type BusyAction = ModerationAction | 'delete'

function failureMessage(status: number, message: string, details: string[]): string {
  const base = details.length > 0 ? details.join('. ') : message
  if (status === 403) return `${base} Admin access required.`
  if (status === 404) return 'This job no longer exists.'
  return base || 'Something went wrong. Please try again.'
}

/** Moderation queue table. Approve publishes the job; reject moves it to
 *  MODERATED (off the public board). No backend state guard, so the UI
 *  only offers actions that make sense for the current status. */
export function AdminJobsTable({
  jobs,
  onChanged,
}: {
  jobs: JobResponse[]
  onChanged: () => void | Promise<void>
}) {
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [busyAction, setBusyAction] = React.useState<BusyAction | null>(null)

  const runModerate = async (job: JobResponse, action: ModerationAction) => {
    setBusyId(job.id)
    setBusyAction(action)
    try {
      const result = await moderateJobFn({ data: { jobId: job.id, action } })
      if (!result.ok) {
        toast.error(failureMessage(result.status, result.message, result.details))
        return
      }
      toast.success(action === 'approve' ? `“${job.title}” published` : `“${job.title}” rejected`)
      await onChanged()
    } finally {
      setBusyId(null)
      setBusyAction(null)
    }
  }

  const runDelete = async (job: JobResponse) => {
    setBusyId(job.id)
    setBusyAction('delete')
    try {
      const result = await deleteJobFn({ data: { jobId: job.id } })
      if (!result.ok) {
        toast.error(failureMessage(result.status, result.message, result.details))
        return
      }
      toast.success('Job deleted')
      await onChanged()
    } finally {
      setBusyId(null)
      setBusyAction(null)
    }
  }

  return (
    <Table>
      <TableCaption>All job postings in this queue. Approving publishes a job; rejecting removes it from the board.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Job</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden lg:table-cell">Details</TableHead>
          <TableHead className="hidden md:table-cell">Created</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {jobs.map((job) => {
          const salary = formatSalary(job)
          const busy = busyId === job.id
          return (
            <TableRow key={job.id}>
              <TableCell className="max-w-56">
                <div className="flex flex-col">
                  <span className="truncate font-medium">{job.title}</span>
                  <span className="truncate text-xs text-muted-foreground">{job.companyName}</span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={jobStatusVariant(job.status)}>{jobStatusLabel(job.status)}</Badge>
              </TableCell>
              <TableCell className="hidden max-w-64 text-muted-foreground lg:table-cell">
                <div className="flex flex-col">
                  <span className="truncate">
                    {[job.location, humanizeEnum(job.workMode), humanizeEnum(job.employmentType)].filter(Boolean).join(' · ') || '—'}
                  </span>
                  {salary ? <span className="truncate text-xs">{salary}</span> : null}
                </div>
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">{formatDate(job.createdAt) ?? '—'}</TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/jobs/$jobId" params={{ jobId: job.id }} aria-label={`View posting for ${job.title}`}>
                      <Eye aria-hidden /> View
                    </Link>
                  </Button>
                  {/* Admins reuse the recruiter applications view (backend allows ADMIN). */}
                  <Button asChild variant="ghost" size="sm">
                    <Link
                      to="/recruiter/jobs/$jobId/applications"
                      params={{ jobId: job.id }}
                      aria-label={`View applications for ${job.title}`}
                    >
                      <ClipboardList aria-hidden /> Applications
                    </Link>
                  </Button>
                  {job.status !== 'PUBLISHED' ? (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void runModerate(job, 'approve')}
                    >
                      {busy && busyAction === 'approve' ? (
                        <Loader2 aria-hidden className="animate-spin" />
                      ) : (
                        <CheckCircle2 aria-hidden />
                      )}
                      Approve
                    </Button>
                  ) : null}
                  {job.status !== 'MODERATED' ? (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" disabled={busy} aria-label={`Reject ${job.title}`}>
                          <XCircle aria-hidden /> Reject
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Reject this job?</AlertDialogTitle>
                          <AlertDialogDescription>
                            “{job.title}” at {job.companyName} will be marked as moderated and removed from the public
                            board. The recruiter can still see it in their jobs list.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={busy}>Keep job</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={(e) => {
                              e.preventDefault()
                              void runModerate(job, 'reject')
                            }}
                            disabled={busy}
                          >
                            {busy && busyAction === 'reject' ? 'Rejecting…' : 'Reject job'}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  ) : null}
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" disabled={busy} aria-label={`Delete ${job.title}`}>
                        <Trash2 aria-hidden /> Delete
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete this job?</AlertDialogTitle>
                        <AlertDialogDescription>
                          “{job.title}” at {job.companyName} will be permanently deleted
                          {job.status === 'PUBLISHED' ? ' and removed from the public board' : ''}. This cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={busy}>Keep job</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(e) => {
                            e.preventDefault()
                            void runDelete(job)
                          }}
                          disabled={busy}
                        >
                          {busy && busyAction === 'delete' ? 'Deleting…' : 'Delete job'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
