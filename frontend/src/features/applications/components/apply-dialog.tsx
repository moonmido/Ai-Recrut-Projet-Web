import * as React from 'react'
import { useForm } from '@tanstack/react-form'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CheckCircle2, FileText, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { fieldError } from '@/features/auth/components/auth-form-shared'
import { aiMatchLabel, applicationStatusLabel, applicationStatusVariant } from '@/features/applications/format'
import type { ApplicationResponse } from '@/features/applications/types'
import type { JobResponse } from '@/features/jobs/types'
import { applyFn, listMyApplicationsFn } from '@/lib/applications.functions'
import { listMyCvsFn } from '@/lib/candidate.functions'

const NONE = '__none__'

const applyFormSchema = z.object({
  coverLetter: z.string().trim().max(5000, 'At most 5000 characters'),
  cvDocumentId: z.string(),
})

/** Whether the signed-in candidate already applied to this job (searches
 *  the first 100 of their applications). Undefined while loading/failed. */
export function useMyApplicationForJob(jobId: string, enabled: boolean) {
  const query = useQuery({
    queryKey: ['my-applications', 'check', jobId],
    queryFn: async () => {
      const result = await listMyApplicationsFn({ data: { page: 0, size: 100 } })
      if (!result.ok) return null
      return result.data.content.find((a) => a.jobId === jobId) ?? null
    },
    enabled,
    staleTime: 30_000,
  })
  return query.data as ApplicationResponse | null | undefined
}

function applyFailureHint(status: number): string {
  if (status === 409) return 'You have already applied for this job.'
  if (status === 400) return 'This job is not open for applications (it may be unpublished, closed, or past its deadline).'
  if (status === 503) return 'The job service is temporarily unavailable. Please try again in a moment.'
  if (status === 403) return 'Only candidates can apply to jobs.'
  return ''
}

export function ApplyDialog({ job }: { job: JobResponse }) {
  const queryClient = useQueryClient()
  const [open, setOpen] = React.useState(false)
  const [submitted, setSubmitted] = React.useState<ApplicationResponse | null>(null)
  const [serverError, setServerError] = React.useState<string | null>(null)

  const cvsQuery = useQuery({
    queryKey: ['my-cvs', 'apply'],
    queryFn: async () => {
      const result = await listMyCvsFn()
      return result.ok ? result.data : null
    },
    enabled: open,
    staleTime: 30_000,
  })
  const cvs = cvsQuery.data ?? []

  const form = useForm({
    defaultValues: { coverLetter: '', cvDocumentId: NONE },
    validators: { onChange: applyFormSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const result = await applyFn({
        data: {
          jobId: job.id,
          coverLetter: value.coverLetter.trim() || undefined,
          cvDocumentId: value.cvDocumentId === NONE ? null : value.cvDocumentId,
        },
      })
      if (!result.ok) {
        const base = result.details.length > 0 ? result.details.join('. ') : result.message
        const hint = applyFailureHint(result.status)
        const message = hint && !base.toLowerCase().includes(hint.split('.')[0]!.toLowerCase()) ? `${base} ${hint}` : base || hint
        setServerError(message)
        toast.error(message)
        if (result.status === 409) {
          await queryClient.invalidateQueries({ queryKey: ['my-applications', 'check', job.id] })
        }
        return
      }
      setSubmitted(result.data)
      setOpen(false)
      toast.success('Application submitted')
      await queryClient.invalidateQueries({ queryKey: ['my-applications', 'check', job.id] })
    },
  })

  if (submitted) {
    const aiLabel = aiMatchLabel(submitted.aiMatchStatus, submitted.aiMatchScore)
    return (
      <div className="flex flex-col gap-3 rounded-md border bg-muted/40 px-3 py-3" role="status">
        <p className="flex items-center gap-2 text-sm font-medium">
          <CheckCircle2 aria-hidden className="size-4 text-emerald-600" />
          Application submitted
          <Badge variant={applicationStatusVariant(submitted.status)}>{applicationStatusLabel(submitted.status)}</Badge>
        </p>
        {submitted.aiMatchScore != null ? (
          <div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>AI match</span>
              <span>{aiLabel}</span>
            </div>
            <Progress value={submitted.aiMatchScore} className="mt-1" aria-label={`AI match score ${submitted.aiMatchScore} of 100`} />
          </div>
        ) : aiLabel ? (
          <p className="text-sm text-muted-foreground">
            {aiLabel} — your application was still submitted successfully. AI scores are decision support only.
          </p>
        ) : null}
        <Button asChild variant="outline" size="sm">
          <Link to="/candidate/my-applications/$applicationId" params={{ applicationId: submitted.id }}>
            View your application
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setServerError(null)
      }}
    >
      <DialogTrigger asChild>
        <Button>Apply now</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Apply for {job.title}</DialogTitle>
          <DialogDescription>
            at {job.companyName}. Submitting runs an AI match, which can take a moment — your application is saved
            either way.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
          className="flex flex-col gap-4"
          noValidate
        >
          {serverError ? (
            <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </p>
          ) : null}

          <form.Field name="cvDocumentId">
            {(field) => (
              <div className="flex flex-col gap-2">
                <Label htmlFor="apply-cv">CV to attach (optional)</Label>
                <Select value={field.state.value} onValueChange={(v) => field.handleChange(v)} disabled={cvsQuery.isLoading}>
                  <SelectTrigger id="apply-cv">
                    <SelectValue placeholder={cvsQuery.isLoading ? 'Loading your CVs…' : 'No specific CV'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>No specific CV</SelectItem>
                    {cvs.map((cv) => (
                      <SelectItem key={cv.id} value={cv.id}>
                        {cv.originalFileName ?? 'CV'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {cvs.length === 0 && !cvsQuery.isLoading ? (
                  <p className="text-xs text-muted-foreground">
                    <FileText aria-hidden className="mr-1 inline size-3.5" />
                    No CVs uploaded yet — you can{' '}
                    <Link to="/candidate/cv" className="underline underline-offset-4">
                      upload one first
                    </Link>
                    , or apply without attaching one.
                  </p>
                ) : cvsQuery.isError ? (
                  <p className="text-xs text-destructive">Could not load your CVs; you can still apply without one.</p>
                ) : null}
              </div>
            )}
          </form.Field>

          <form.Field name="coverLetter">
            {(field) => {
              const error = fieldError(field.state.meta.errors)
              return (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="apply-coverLetter">Cover letter (optional)</Label>
                  <Textarea
                    id="apply-coverLetter"
                    rows={5}
                    placeholder="A few lines on why you are a good fit…"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    aria-invalid={!!error}
                  />
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
              )
            }}
          </form.Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 aria-hidden className="animate-spin" /> Submitting — AI match running…
                    </>
                  ) : (
                    'Submit application'
                  )}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
