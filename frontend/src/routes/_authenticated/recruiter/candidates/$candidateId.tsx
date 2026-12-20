import { Link, createFileRoute, notFound, redirect, useRouter } from '@tanstack/react-router'
import { ArrowLeft, Download } from 'lucide-react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AiMatchRunner } from '@/features/ai/components/ai-match-section'
import { candidateDisplayName } from '@/features/candidate/format'
import { StaffCandidateProfile } from '@/features/candidate/components/staff-candidate-profile'
import { RecruiterSubnav } from '@/features/recruiter/components/recruiter-subnav'
import { getCandidateFn } from '@/lib/candidate.functions'
import { getJobFn } from '@/lib/jobs.functions'

// Optional context carried from an application/recommendation: the job to
// match against and the CV attached to that application (staff download).
const searchSchema = z.object({
  jobId: z.uuid().optional(),
  cvDocumentId: z.uuid().optional(),
})

export const Route = createFileRoute('/_authenticated/recruiter/candidates/$candidateId')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'RECRUITER' && context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  loaderDeps: ({ search: { jobId } }) => ({ jobId }),
  loader: async ({ params, deps: { jobId } }) => {
    const result = await getCandidateFn({ data: { candidateId: params.candidateId } })
    if (!result.ok) {
      if (result.status === 401) throw redirect({ to: '/login' })
      if (result.status === 404) throw notFound()
      throw new Error(result.details.length > 0 ? result.details.join('. ') : result.message)
    }
    // Job title is display-only context for the AI match runner.
    const job = jobId ? await getJobFn({ data: { jobId } }).then((r) => (r.ok ? r.job : null)).catch(() => null) : null
    return { candidate: result.data, job }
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
      <h1 className="text-2xl font-bold tracking-tight">Candidate not found</h1>
      <p className="mt-2 text-muted-foreground">This candidate profile may not exist.</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/recruiter/candidates" search={{ page: 0 }}>
          <ArrowLeft aria-hidden /> All candidates
        </Link>
      </Button>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load this candidate</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: CandidateDetailPage,
})

function CandidateDetailPage() {
  const { candidate, job } = Route.useLoaderData()
  const { jobId, cvDocumentId } = Route.useSearch()
  const router = useRouter()
  const invalidate = () => router.invalidate()

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button asChild variant="ghost" className="-ml-2">
          <Link to="/recruiter/candidates" search={{ page: 0 }}>
            <ArrowLeft aria-hidden /> All candidates
          </Link>
        </Button>
        <RecruiterSubnav active="candidates" />
      </div>

      <header className="mt-4">
        <h1 className="text-2xl font-semibold">{candidateDisplayName(candidate, candidate.id)}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Candidate profile shown to recruiters — contact details, location, links and preferences are hidden by the
          platform.
        </p>
      </header>

      <div className="mt-6 flex flex-col gap-6">
        {cvDocumentId ? (
          <Card>
            <CardHeader>
              <CardTitle>CV</CardTitle>
              <CardDescription>The CV attached to this candidate&apos;s application to your job.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" size="sm">
                <a href={`/api/cv-download/${cvDocumentId}?from=staff`}>
                  <Download aria-hidden /> Download CV
                </a>
              </Button>
            </CardContent>
          </Card>
        ) : null}

        <StaffCandidateProfile profile={candidate} />

        {jobId ? (
          <AiMatchRunner
            jobId={jobId}
            candidateId={candidate.id}
            onMatched={invalidate}
          />
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>AI match</CardTitle>
              <CardDescription>
                Open this candidate from an application or a job&apos;s recommendations to score them against that job.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
        {job ? (
          <p className="text-sm text-muted-foreground">
            Matching against: <span className="font-medium text-foreground">{job.title} — {job.companyName}</span>
          </p>
        ) : null}
      </div>
    </div>
  )
}
