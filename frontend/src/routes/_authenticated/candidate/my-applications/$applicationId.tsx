import { Link, createFileRoute, notFound, redirect, useRouter } from '@tanstack/react-router'
import { ArrowLeft, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AiMatchSummary,
  ApplicationHistoryTimeline,
  ApplicationStatusBadge,
  WithdrawButton,
} from '@/features/applications/components/application-shared'
import { formatAppliedAt } from '@/features/applications/format'
import { CandidateSubnav } from '@/features/candidate/components/candidate-subnav'
import { getApplicationFn, getApplicationHistoryFn } from '@/lib/applications.functions'
import { getJobFn } from '@/lib/jobs.functions'

export const Route = createFileRoute('/_authenticated/candidate/my-applications/$applicationId')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'CANDIDATE') throw redirect({ to: '/dashboard' })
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
    // Job title is display-only: a deleted/closed job must not break the page.
    const job = await getJobFn({ data: { jobId: appResult.data.jobId } })
      .then((r) => (r.ok ? r.job : null))
      .catch(() => null)
    return {
      application: appResult.data,
      history: historyResult.ok ? historyResult.data : [],
      historyError: historyResult.ok ? null : historyResult.message,
      job,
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
      <p className="mt-2 text-muted-foreground">This application may not exist or may not be yours.</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/candidate/my-applications" search={{ page: 0 }}>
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
  component: ApplicationDetailPage,
})

function ApplicationDetailPage() {
  const { application, history, historyError, job } = Route.useLoaderData()
  const router = useRouter()

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button asChild variant="ghost" className="-ml-2">
          <Link to="/candidate/my-applications" search={{ page: 0 }}>
            <ArrowLeft aria-hidden /> All applications
          </Link>
        </Button>
        <CandidateSubnav active="applications" />
      </div>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">{job ? `${job.title} — ${job.companyName}` : 'Your application'}</h1>
          <ApplicationStatusBadge status={application.status} />
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Applied {formatAppliedAt(application.appliedAt) ?? application.appliedAt}
          {job ? (
            <>
              {' · '}
              <Link to="/jobs/$jobId" params={{ jobId: application.jobId }} className="underline underline-offset-4">
                View job posting
              </Link>
            </>
          ) : null}
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>AI match</CardTitle>
            <CardDescription>Computed when you applied; decision support only.</CardDescription>
          </CardHeader>
          <CardContent>
            <AiMatchSummary application={application} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your application</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {application.coverLetter ? (
              <div>
                <h2 className="text-sm font-semibold">Cover letter</h2>
                <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{application.coverLetter}</p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No cover letter was submitted with this application.</p>
            )}
            {application.cvDocumentId ? (
              <div>
                <Button asChild variant="outline" size="sm">
                  <a href={`/api/cv-download/${application.cvDocumentId}?from=me`}>
                    <Download aria-hidden /> Download attached CV
                  </a>
                </Button>
              </div>
            ) : null}
            <div>
              <WithdrawButton application={application} onChanged={() => router.invalidate()} />
            </div>
          </CardContent>
        </Card>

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
