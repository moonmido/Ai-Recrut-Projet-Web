import { Link, createFileRoute, notFound, redirect, useRouter } from '@tanstack/react-router'
import { ArrowLeft, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AiMatchRunner } from '@/features/ai/components/ai-match-section'
import {
  AiMatchSummary,
  ApplicationHistoryTimeline,
  ApplicationStatusBadge,
  StatusChangeControl,
} from '@/features/applications/components/application-shared'
import { formatAppliedAt } from '@/features/applications/format'
import { candidateDisplayName } from '@/features/candidate/format'
import { StaffCandidateProfile } from '@/features/candidate/components/staff-candidate-profile'
import { RecruiterSubnav } from '@/features/recruiter/components/recruiter-subnav'
import { getApplicationFn, getApplicationHistoryFn } from '@/lib/applications.functions'
import { getCandidateFn } from '@/lib/candidate.functions'
import { getJobFn } from '@/lib/jobs.functions'

export const Route = createFileRoute('/_authenticated/recruiter/applications/$applicationId')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'RECRUITER' && context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  loader: async ({ params }) => {
    const [appResult, historyResult] = await Promise.all([
      getApplicationFn({ data: { applicationId: params.applicationId } }),
      getApplicationHistoryFn({ data: { applicationId: params.applicationId } }),
    ])
    if (!appResult.ok) {
      if (appResult.status === 401) throw redirect({ to: '/login' })
      if (appResult.status === 404) throw notFound()
      throw new Error(appResult.details.length > 0 ? appResult.details.join('. ') : appResult.message)
    }
    const application = appResult.data
    // Display-only lookups: a deleted job/candidate must not break the page.
    const [jobResult, candidateResult] = await Promise.all([
      getJobFn({ data: { jobId: application.jobId } }).catch(() => null),
      getCandidateFn({ data: { candidateId: application.candidateId } }).catch(() => null),
    ])
    return {
      application,
      history: historyResult.ok ? historyResult.data : [],
      historyError: historyResult.ok ? null : historyResult.message,
      job: jobResult?.ok ? jobResult.job : null,
      candidate: candidateResult?.ok ? candidateResult.data : null,
    }
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-48 w-full" />
      <Skeleton className="mt-6 h-48 w-full" />
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Application not found</h1>
      <p className="mt-2 text-muted-foreground">This application may not exist or may not be for one of your jobs.</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/recruiter/applications" search={{ page: 0 }}>
          <ArrowLeft aria-hidden /> All applications
        </Link>
      </Button>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load this application</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: RecruiterApplicationDetailPage,
})

function RecruiterApplicationDetailPage() {
  const { application, history, historyError, job, candidate } = Route.useLoaderData()
  const router = useRouter()
  const invalidate = () => router.invalidate()
  const candidateName = candidateDisplayName(candidate, application.candidateId)

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="ghost" className="-ml-2">
            <Link to="/recruiter/applications" search={{ page: 0 }}>
              <ArrowLeft aria-hidden /> All applications
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link to="/recruiter/jobs/$jobId/applications" params={{ jobId: application.jobId }}>
              Applications for this job
            </Link>
          </Button>
        </div>
        <RecruiterSubnav active="applications" />
      </div>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">
            {candidateName}
            {job ? <span className="text-muted-foreground"> — {job.title}</span> : null}
          </h1>
          <ApplicationStatusBadge status={application.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Applied {formatAppliedAt(application.appliedAt) ?? application.appliedAt}
          {job ? ` · ${job.companyName}` : ''}
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Review</CardTitle>
            <CardDescription>Move the application through your hiring pipeline.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <StatusChangeControl application={application} onChanged={invalidate} />
            {application.cvDocumentId ? (
              <div>
                <Button asChild variant="outline" size="sm">
                  <a href={`/api/cv-download/${application.cvDocumentId}?from=staff`}>
                    <Download aria-hidden /> Download attached CV
                  </a>
                </Button>
              </div>
            ) : null}
            <p className="text-sm text-muted-foreground">
              <Link
                to="/recruiter/candidates/$candidateId"
                params={{ candidateId: application.candidateId }}
                search={{ jobId: application.jobId, cvDocumentId: application.cvDocumentId ?? undefined }}
                className="underline underline-offset-4"
              >
                Open full candidate profile
              </Link>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cover letter</CardTitle>
          </CardHeader>
          <CardContent>
            {application.coverLetter ? (
              <p className="text-sm whitespace-pre-wrap text-muted-foreground">{application.coverLetter}</p>
            ) : (
              <p className="text-sm text-muted-foreground">No cover letter was submitted with this application.</p>
            )}
          </CardContent>
        </Card>

        {candidate ? (
          <StaffCandidateProfile profile={candidate} />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Candidate profile</CardTitle>
              <CardDescription>Could not be loaded; the application itself is unaffected.</CardDescription>
            </CardHeader>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>AI match recorded at apply time</CardTitle>
            <CardDescription>Computed when the candidate applied; decision support only.</CardDescription>
          </CardHeader>
          <CardContent>
            <AiMatchSummary application={application} />
          </CardContent>
        </Card>

        <AiMatchRunner jobId={application.jobId} candidateId={application.candidateId} onMatched={invalidate} />

        {historyError ? (
          <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            Status history could not be loaded: {historyError}
          </p>
        ) : null}
        <ApplicationHistoryTimeline history={history} />
      </div>
    </div>
  )
}
