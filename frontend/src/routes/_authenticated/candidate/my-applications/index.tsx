import { Link, createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Briefcase } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { ApplicationStatusBadge, WithdrawButton } from '@/features/applications/components/application-shared'
import { aiMatchLabel, formatAppliedAt } from '@/features/applications/format'
import { APPLICATION_PAGE_SIZE } from '@/features/applications/types'
import { CandidateSubnav } from '@/features/candidate/components/candidate-subnav'
import type { JobResponse } from '@/features/jobs/types'
import { listMyApplicationsFn } from '@/lib/applications.functions'
import { getJobFn } from '@/lib/jobs.functions'
import { z } from 'zod'

const searchSchema = z.object({
  page: z.coerce.number().int().min(0).catch(0),
})

async function jobTitle(jobId: string): Promise<JobResponse | null> {
  const result = await getJobFn({ data: { jobId } })
  return result.ok ? result.job : null
}

export const Route = createFileRoute('/_authenticated/candidate/my-applications/')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'CANDIDATE') throw redirect({ to: '/dashboard' })
  },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: async ({ deps: { page } }) => {
    const result = await listMyApplicationsFn({ data: { page, size: APPLICATION_PAGE_SIZE } })
    if (!result.ok) {
      if (result.status === 401) throw redirect({ to: '/login' })
      throw new Error(result.details.length > 0 ? result.details.join('. ') : result.message)
    }
    // ApplicationResponse carries only jobId — resolve titles for display
    // (tolerating jobs that were deleted/closed in the meantime).
    const jobs = await Promise.all(result.data.content.map((a) => jobTitle(a.jobId)))
    const jobById = new Map<string, JobResponse>()
    jobs.forEach((job) => {
      if (job) jobById.set(job.id, job)
    })
    return { page: result.data, jobById }
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-32 w-full" />
      <Skeleton className="mt-4 h-32 w-full" />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load your applications</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: MyApplicationsPage,
})

function MyApplicationsPage() {
  const { page, jobById } = Route.useLoaderData()
  const { page: currentPage } = Route.useSearch()
  const router = useRouter()

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">My applications</h1>
        <CandidateSubnav active="applications" />
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {page.content.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-3 py-8">
              <Briefcase aria-hidden className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">You have not applied to any jobs yet.</p>
              <Button asChild variant="outline" size="sm">
                <Link to="/jobs" search={{ page: 0 }}>
                  Browse jobs
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          page.content.map((application) => {
            const job = jobById.get(application.jobId)
            const aiLabel = aiMatchLabel(application.aiMatchStatus, application.aiMatchScore)
            return (
              <Card key={application.id}>
                <CardContent className="flex flex-col gap-3 py-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to="/candidate/my-applications/$applicationId"
                        params={{ applicationId: application.id }}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {job ? `${job.title} — ${job.companyName}` : 'Applied job'}
                      </Link>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Applied {formatAppliedAt(application.appliedAt) ?? application.appliedAt}
                        {aiLabel ? ` · AI match: ${aiLabel}` : ''}
                      </p>
                    </div>
                    <ApplicationStatusBadge status={application.status} />
                  </div>
                  {application.coverLetter ? (
                    <p className="line-clamp-2 text-sm whitespace-pre-wrap text-muted-foreground">{application.coverLetter}</p>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    {job ? (
                      <Button asChild variant="ghost" size="sm">
                        <Link to="/jobs/$jobId" params={{ jobId: application.jobId }}>
                          View job posting
                        </Link>
                      </Button>
                    ) : null}
                    <WithdrawButton application={application} onChanged={() => router.invalidate()} />
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>

      {page.totalPages > 1 ? (
        <nav aria-label="Applications pages" className="mt-6 flex items-center justify-between">
          <Button
            asChild
            variant="outline"
            disabled={page.first}
            aria-disabled={page.first}
          >
            {page.first ? (
              <span>
                <ArrowLeft aria-hidden /> Previous
              </span>
            ) : (
              <Link to="/candidate/my-applications" search={{ page: currentPage - 1 }}>
                <ArrowLeft aria-hidden /> Previous
              </Link>
            )}
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page.number + 1} of {page.totalPages}
          </span>
          <Button asChild variant="outline" disabled={page.last} aria-disabled={page.last}>
            {page.last ? (
              <span>
                Next <ArrowRight aria-hidden />
              </span>
            ) : (
              <Link to="/candidate/my-applications" search={{ page: currentPage + 1 }}>
                Next <ArrowRight aria-hidden />
              </Link>
            )}
          </Button>
        </nav>
      ) : null}
    </div>
  )
}
