import * as React from 'react'
import { Link } from '@tanstack/react-router'
import { ClipboardList, Eye, Loader2, Trash2 } from 'lucide-react'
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
import { JobFormDialog } from '@/features/jobs/components/job-form-dialog'
import { canCloseJob, canPublishJob, formatDate, formatSalary, humanizeEnum, jobStatusLabel, jobStatusVariant } from '@/features/jobs/format'
import type { JobResponse } from '@/features/jobs/types'
import { closeJobFn, deleteJobFn, publishJobFn } from '@/lib/jobs.functions'

type BusyAction = 'publish' | 'close' | 'delete'

function failureMessage(status: number, message: string, details: string[]): string {
  const base = details.length > 0 ? details.join('. ') : message
  if (status === 403) return `${base} You can only manage your own jobs.`
  if (status === 404) return 'This job no longer exists.'
  return base || 'Something went wrong. Please try again.'
}

export function RecruiterJobsTable({
  jobs,
  onChanged,
}: {
  jobs: JobResponse[]
  onChanged: () => void | Promise<void>
}) {
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [busyAction, setBusyAction] = React.useState<BusyAction | null>(null)

  const run = async (job: JobResponse, action: BusyAction) => {
    setBusyId(job.id)
    setBusyAction(action)
    try {
      const result =
        action === 'publish'
          ? await publishJobFn({ data: { jobId: job.id } })
          : action === 'close'
            ? await closeJobFn({ data: { jobId: job.id } })
            : await deleteJobFn({ data: { jobId: job.id } })
      if (!result.ok) {
        toast.error(failureMessage(result.status, result.message, result.details))
        return
      }
      toast.success(
        action === 'publish' ? 'Job published' : action === 'close' ? 'Job closed' : 'Job deleted',
      )
      await onChanged()
    } finally {
      setBusyId(null)
      setBusyAction(null)
    }
  }

  return (
    <Table>
      <TableCaption>Your job postings, newest first.</TableCaption>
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
                  {job.status === 'PUBLISHED' ? (
                    <Button asChild variant="ghost" size="sm">
                      <Link to="/jobs/$jobId" params={{ jobId: job.id }} aria-label={`View public posting for ${job.title}`}>
                        <Eye aria-hidden /> View
                      </Link>
                    </Button>
                  ) : null}
                  <Button asChild variant="ghost" size="sm">
                    <Link
                      to="/recruiter/jobs/$jobId/applications"
                      params={{ jobId: job.id }}
                      aria-label={`View applications for ${job.title}`}
                    >
                      <ClipboardList aria-hidden /> Applications
                    </Link>
                  </Button>
                  <JobFormDialog job={job} onSaved={onChanged} />
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!canPublishJob(job.status) || busy}
                    onClick={() => void run(job, 'publish')}
                  >
                    {busy && busyAction === 'publish' ? <Loader2 aria-hidden className="animate-spin" /> : null}
                    Publish
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!canCloseJob(job.status) || busy}
                    onClick={() => void run(job, 'close')}
                  >
                    {busy && busyAction === 'close' ? <Loader2 aria-hidden className="animate-spin" /> : null}
                    Close
                  </Button>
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
                          {job.status === 'PUBLISHED' ? ' and removed from the public board' : ''}. This cannot be
                          undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={busy}>Keep job</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(e) => {
                            e.preventDefault()
                            void run(job, 'delete')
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
