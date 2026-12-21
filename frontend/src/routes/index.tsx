import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Sparkles, UserRound, FileText, ShieldCheck, Zap } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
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

const stats = [
  { value: 'AI', label: 'Match scoring' },
  { value: '1', label: 'Unified pipeline' },
  { value: '100%', label: 'Human decisions' },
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
    <div className="mx-auto max-w-6xl px-4 pb-20">
      <section className="relative flex flex-col items-start gap-7 overflow-hidden rounded-3xl border bg-card/60 px-6 py-16 shadow-sm sm:px-10 lg:px-14 lg:py-20">
        <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 size-80 rounded-full bg-brand-mist/20 blur-3xl" />

        <Badge variant="outline" className="relative rounded-full border-primary/30 bg-primary/5 px-3 py-1 text-primary">
          <Zap className="size-3.5" aria-hidden /> AI-assisted hiring, human-led decisions
        </Badge>

        <h1 className="relative max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
          Find your next role,
          <br className="hidden sm:block" /> or your next <span className="text-gradient">great hire</span>.
        </h1>
        <p className="relative max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          An AI-assisted recruitment platform connecting candidates and recruiters. Browse published jobs below — no
          account needed — or create one to apply and manage applications.
        </p>
        <div className="relative flex flex-wrap gap-3">
          <Button asChild size="lg" className="rounded-full">
            <Link to="/jobs" search={{ page: 0 }}>
              Browse jobs <ArrowRight aria-hidden />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link to="/register">Create an account</Link>
          </Button>
        </div>

        <dl className="relative mt-4 grid w-full max-w-lg grid-cols-3 gap-4 border-t pt-6">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col gap-1">
              <dt className="text-2xl font-semibold tracking-tight text-primary">{stat.value}</dt>
              <dd className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{stat.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Latest published jobs" className="mt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Open roles</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">Latest jobs</h2>
          </div>
          <Button asChild variant="ghost" className="rounded-full">
            <Link to="/jobs" search={{ page: 0 }}>
              View all jobs <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        {!latest.ok ? (
          <p role="alert" className="rounded-2xl border border-destructive/40 bg-destructive/10 px-4 py-6 text-sm text-destructive">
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

      <section className="mt-20">
        <div className="mb-8 max-w-xl">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">Why it works</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Built for both sides of the table</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="surface-hover h-full rounded-2xl">
              <CardHeader>
                <span className="mb-3 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  <feature.icon className="size-5" aria-hidden />
                </span>
                <CardTitle>{feature.title}</CardTitle>
                <CardDescription>{feature.description}</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5" aria-hidden /> Available to signed-in candidates and recruiters.
                </span>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
