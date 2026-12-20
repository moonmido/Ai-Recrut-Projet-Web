import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Sparkles, UserRound, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { JobCard } from '@/features/jobs/components/job-card'
import { EmptyState, ErrorState } from '@/components/state'
import { JobListSkeleton } from '@/features/jobs/components/job-list-skeleton'
import { listPublishedJobsFn } from '@/lib/jobs.functions'

const features = [
  {
    icon: UserRound,
    title: 'Candidate profiles',
    description: 'Build a complete profile with education, experience, skills and your CV.',
  },
  {
    icon: Sparkles,
    title: 'AI-assisted matching',
    description: 'AI scores candidate–job fit and analyses CVs to support — never replace — hiring decisions.',
  },
  {
    icon: FileText,
    title: 'Tracked applications',
    description: 'Follow every application through review, shortlist, interview and outcome.',
  },
]

export const Route = createFileRoute('/')({
  // A backend outage must not blank the landing page: failures degrade to
  // an inline notice in the jobs section (hero/features still render).
  loader: async () => listPublishedJobsFn({ data: { page: 0, size: 6 } }),
  pendingComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <section className="flex flex-col items-start gap-6">
        <div className="bg-accent h-10 w-2/3 max-w-xl animate-pulse rounded-md" />
        <div className="bg-accent h-5 w-1/2 max-w-md animate-pulse rounded-md" />
      </section>
      <div className="mt-16">
        <JobListSkeleton count={3} />
      </div>
    </div>
  ),
  errorComponent: ({ error, reset }) => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <ErrorState title="Could not load the latest jobs" error={error} onRetry={reset} />
    </div>
  ),
  component: RouteComponent,
})

function RouteComponent() {
  const latest = Route.useLoaderData()

  return (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <section className="flex flex-col items-start gap-6">
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight">Find your next role, or your next hire.</h1>
        <p className="max-w-xl text-muted-foreground">
          An AI-assisted recruitment platform connecting candidates and recruiters. Browse published jobs below — no
          account needed — or create one to apply and manage applications.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/jobs" search={{ page: 0 }}>
              Browse jobs
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/register">Create an account</Link>
          </Button>
        </div>
      </section>

      <section aria-label="Latest published jobs" className="mt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight">Latest jobs</h2>
          <Button asChild variant="ghost">
            <Link to="/jobs" search={{ page: 0 }}>
              View all jobs <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        {!latest.ok ? (
          <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 px-4 py-6 text-sm text-destructive">
            {latest.message || 'Jobs are unavailable right now. Please try again in a moment.'}
          </p>
        ) : latest.jobs.length === 0 ? (
          <EmptyState
            title="No published jobs yet"
            description="Check back soon — or register as a recruiter to post the first one."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latest.jobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-3">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader>
              <feature.icon className="mb-2 size-6" />
              <CardTitle>{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Available to signed-in candidates and recruiters.
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  )
}
