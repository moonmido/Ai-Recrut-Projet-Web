import { Link, createFileRoute, notFound, redirect, useRouter } from '@tanstack/react-router'
import { ArrowLeft, Briefcase } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { RecommendationsList } from '@/features/ai/components/ai-match-section'
import { RecruiterApplicationsTable } from '@/features/applications/components/recruiter-applications-list'
import type { ProfileResponse } from '@/features/candidate/types'
import { RecruiterSubnav } from '@/features/recruiter/components/recruiter-subnav'
import { listJobRecommendationsFn } from '@/lib/ai.functions'
import { listJobApplicationsFn } from '@/lib/applications.functions'
import { getCandidateFn } from '@/lib/candidate.functions'
import { getJobFn } from '@/lib/jobs.functions'

async function candidateProfile(candidateId: string): Promise<ProfileResponse | null> {
  const result = await getCandidateFn({ data: { candidateId } })
  return result.ok ? result.data : null
}

export const Route = createFileRoute('/_authenticated/recruiter/jobs/$jobId/applications')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'RECRUITER' && context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  loader: async ({ params }) => {
    const [jobResult, appsResult] = await Promise.all([
      getJobFn({ data: { jobId: params.jobId } }),
      listJobApplicationsFn({ data: { jobId: params.jobId } }),
    ])
    if (!appsResult.ok) {
      if (appsResult.status === 401) throw redirect({ to: '/login' })
      if (appsResult.status === 404) throw notFound()
      throw new Error(appsResult.details.length > 0 ? appsResult.details.join('. ') : appsResult.message)
    }
    // Recommendations are a side panel: a failure (e.g. AI service down)
    // must not break the applications list, so it degrades to a notice.
    const recsResult = await listJobRecommendationsFn({ data: { jobId: params.jobId } }).catch(() => null)
    const applications = appsResult.data
    const candidateIds = [
      ...new Set([
        ...applications.map((a) => a.candidateId),
        ...(recsResult?.ok ? recsResult.data.map((r) => r.candidateId) : []),
      ]),
    ]
    const candidates = await Promise.all(candidateIds.map(candidateProfile))
    const candidateById = new Map<string, ProfileResponse>()
    candidates.forEach((candidate) => {
      if (candidate) candidateById.set(candidate.id, candidate)
    })
    return {
      job: jobResult.ok ? jobResult.job : null,
      applications,
      candidateById,
      recommendations: recsResult?.ok ? recsResult.data : [],
      recommendationsError: recsResult && !recsResult.ok ? recsResult.message : null,
    }
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Applications not found</h1>
      <p className="mt-2 text-muted-foreground">This job may not exist or may not be yours.</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/recruiter/jobs" search={{ page: 0 }}>
          <ArrowLeft aria-hidden /> Your jobs
        </Link>
      </Button>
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
  component: JobApplicationsPage,
})

function JobApplicationsPage() {
  const { job, applications, candidateById, recommendations, recommendationsError } = Route.useLoaderData()
  const router = useRouter()

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button asChild variant="ghost" className="-ml-2">
          <Link to="/recruiter/jobs" search={{ page: 0 }}>
            <ArrowLeft aria-hidden /> Your jobs
          </Link>
        </Button>
        <RecruiterSubnav active="applications" />
      </div>

      <header className="mt-4">
        <h1 className="text-2xl font-semibold">
          {job ? `${job.title} — ${job.companyName}` : 'Applications for this job'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {applications.length} application{applications.length === 1 ? '' : 's'} received. Open one to review the
          candidate, change its status, or run an AI match.
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-6">
        {recommendationsError ? (
          <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            AI recommendations could not be loaded: {recommendationsError} Applications below are unaffected.
          </p>
        ) : (
          <RecommendationsList recommendations={recommendations} candidateById={candidateById} jobId={job?.id ?? ''} />
        )}

        {applications.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-3 py-8">
              <Briefcase aria-hidden className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                No one has applied yet. Make sure the job is published on the board.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="px-2 py-2 sm:px-4">
              <RecruiterApplicationsTable
                applications={applications}
                candidateById={candidateById}
                showJob={false}
                caption="Applications for this job, newest first."
              />
            </CardContent>
          </Card>
        )}
        <Button variant="ghost" size="sm" className="self-start" onClick={() => void router.invalidate()}>
          Refresh
        </Button>
      </div>
    </div>
  )
}
