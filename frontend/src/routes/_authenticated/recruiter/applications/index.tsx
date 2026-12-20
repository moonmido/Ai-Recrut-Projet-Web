import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Briefcase } from 'lucide-react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { RecruiterApplicationsTable } from '@/features/applications/components/recruiter-applications-list'
import { RECRUITER_APPLICATION_PAGE_SIZE } from '@/features/applications/types'
import type { ProfileResponse } from '@/features/candidate/types'
import type { JobResponse } from '@/features/jobs/types'
import { RecruiterSubnav } from '@/features/recruiter/components/recruiter-subnav'
import { listRecruiterApplicationsFn } from '@/lib/applications.functions'
import { getCandidateFn } from '@/lib/candidate.functions'
import { getJobFn } from '@/lib/jobs.functions'

const searchSchema = z.object({
  page: z.coerce.number().int().min(0).catch(0),
})

async function jobTitle(jobId: string): Promise<JobResponse | null> {
  const result = await getJobFn({ data: { jobId } })
  return result.ok ? result.job : null
}

async function candidateProfile(candidateId: string): Promise<ProfileResponse | null> {
  const result = await getCandidateFn({ data: { candidateId } })
  return result.ok ? result.data : null
}

export const Route = createFileRoute('/_authenticated/recruiter/applications/')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'RECRUITER' && context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: async ({ deps: { page } }) => {
    const result = await listRecruiterApplicationsFn({ data: { page, size: RECRUITER_APPLICATION_PAGE_SIZE } })
    if (!result.ok) {
      if (result.status === 401) throw redirect({ to: '/login' })
      throw new Error(result.details.length > 0 ? result.details.join('. ') : result.message)
    }
    // Display-only lookups (job title / candidate name), tolerant of
    // deleted jobs and candidates. Candidate ids are deduped first.
    const jobIds = [...new Set(result.data.content.map((a) => a.jobId))]
    const candidateIds = [...new Set(result.data.content.map((a) => a.candidateId))]
    const [jobs, candidates] = await Promise.all([
      Promise.all(jobIds.map(jobTitle)),
      Promise.all(candidateIds.map(candidateProfile)),
    ])
    const jobById = new Map<string, JobResponse>()
    jobs.forEach((job) => {
      if (job) jobById.set(job.id, job)
    })
    const candidateById = new Map<string, ProfileResponse>()
    candidates.forEach((candidate) => {
      if (candidate) candidateById.set(candidate.id, candidate)
    })
    return { page: result.data, jobById, candidateById }
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load applications</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: RecruiterApplicationsPage,
})

function RecruiterApplicationsPage() {
  const { page, jobById, candidateById } = Route.useLoaderData()
  const { page: currentPage } = Route.useSearch()

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Applications to your jobs</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Everyone who applied to a posting you own, newest first. Open an application to review the candidate,
            change its status, or run an AI match.
          </p>
        </div>
        <RecruiterSubnav active="applications" />
      </div>

      <div className="mt-6">
        {page.content.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-3 py-8">
              <Briefcase aria-hidden className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No applications yet. Publish a job and candidates can apply from the job board.
              </p>
              <Button asChild variant="outline" size="sm">
                <Link to="/recruiter/jobs" search={{ page: 0 }}>
                  Manage your jobs
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="px-2 py-2 sm:px-4">
              <RecruiterApplicationsTable
                applications={page.content}
                jobById={jobById}
                candidateById={candidateById}
                caption="Applications to your jobs, newest first."
              />
            </CardContent>
          </Card>
        )}
      </div>

      {page.totalPages > 1 ? (
        <nav aria-label="Applications pages" className="mt-6 flex items-center justify-between">
          <Button asChild variant="outline" disabled={page.first} aria-disabled={page.first}>
            {page.first ? (
              <span>
                <ArrowLeft aria-hidden /> Previous
              </span>
            ) : (
              <Link to="/recruiter/applications" search={{ page: currentPage - 1 }}>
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
              <Link to="/recruiter/applications" search={{ page: currentPage + 1 }}>
                Next <ArrowRight aria-hidden />
              </Link>
            )}
          </Button>
        </nav>
      ) : null}
    </div>
  )
}
