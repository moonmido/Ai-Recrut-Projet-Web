import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowLeft, Banknote, Briefcase, CalendarClock, GraduationCap, MapPin, Timer } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ApplicationStatusBadge } from '@/features/applications/components/application-shared'
import { ApplyDialog, useMyApplicationForJob } from '@/features/applications/components/apply-dialog'
import { formatDate, formatSalary, humanizeEnum, isDeadlinePassed } from '@/features/jobs/format'
import type { JobResponse } from '@/features/jobs/types'
import { getJobFn } from '@/lib/jobs.functions'

export const Route = createFileRoute('/jobs/$jobId')({
  loader: async ({ params }) => {
    const result = await getJobFn({ data: { jobId: params.jobId } })
    if (!result.ok) {
      if (result.status === 404) throw notFound()
      throw new Error(result.message)
    }
    return result.job
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-10 w-3/4" />
      <Skeleton className="mt-3 h-5 w-1/3" />
      <Skeleton className="mt-8 h-64 w-full" />
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Job not found</h1>
      <p className="mt-2 text-muted-foreground">This job may have been removed or the link is incorrect.</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/jobs" search={{ page: 0 }}>
          <ArrowLeft aria-hidden /> Back to jobs
        </Link>
      </Button>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load this job</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/jobs" search={{ page: 0 }}>
          <ArrowLeft aria-hidden /> Back to jobs
        </Link>
      </Button>
    </div>
  ),
  component: JobDetailPage,
})

function ApplyArea({ job }: { job: JobResponse }) {
  const { user } = Route.useRouteContext()
  const deadlinePassed = isDeadlinePassed(job)
  const existingApplication = useMyApplicationForJob(job.id, user?.role === 'CANDIDATE')

  if (user?.role === 'CANDIDATE') {
    if (existingApplication) {
      return (
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            You applied to this job <ApplicationStatusBadge status={existingApplication.status} />
          </p>
          <Button asChild variant="outline">
            <Link to="/candidate/my-applications/$applicationId" params={{ applicationId: existingApplication.id }}>
              View your application
            </Link>
          </Button>
        </div>
      )
    }
    if (deadlinePassed) {
      return (
        <div className="flex flex-col gap-2">
          <Button disabled>Apply now</Button>
          <p className="text-sm text-muted-foreground">The application deadline for this job has passed.</p>
        </div>
      )
    }
    return <ApplyDialog job={job} />
  }

  if (!user) {
    return (
      <div className="flex flex-col gap-2">
        <Button asChild>
          <Link to="/login">Log in as a candidate to apply</Link>
        </Button>
        <p className="text-sm text-muted-foreground">
          New here? <Link to="/register" className="underline underline-offset-4">Create a candidate account</Link>.
        </p>
      </div>
    )
  }

  return (
    <p className="text-sm text-muted-foreground">Only candidates can apply to jobs. You are signed in as a {humanizeEnum(user.role)?.toLowerCase()}.</p>
  )
}

function JobDetailPage() {
  const job = Route.useLoaderData()
  const salary = formatSalary(job)
  const deadline = formatDate(job.applicationDeadline)
  const published = formatDate(job.publishedAt ?? job.createdAt)
  const deadlinePassed = isDeadlinePassed(job)
  const skills = job.requiredSkills ?? []
  const categories = job.categories ?? []

  const facts = [
    job.location ? { icon: MapPin, label: 'Location', value: job.location } : null,
    salary ? { icon: Banknote, label: 'Salary', value: salary } : null,
    humanizeEnum(job.workMode) ? { icon: Briefcase, label: 'Work mode', value: humanizeEnum(job.workMode)! } : null,
    humanizeEnum(job.employmentType)
      ? { icon: Briefcase, label: 'Employment type', value: humanizeEnum(job.employmentType)! }
      : null,
    job.minExperienceYears != null && job.minExperienceYears > 0
      ? { icon: Timer, label: 'Experience', value: `${job.minExperienceYears}+ years` }
      : null,
    job.educationLevel ? { icon: GraduationCap, label: 'Education', value: job.educationLevel } : null,
  ].filter((fact): fact is NonNullable<typeof fact> => fact !== null)

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Button asChild variant="ghost" className="mb-6 -ml-2">
        <Link to="/jobs" search={{ page: 0 }}>
          <ArrowLeft aria-hidden /> All jobs
        </Link>
      </Button>

      <header>
        <h1 className="text-3xl font-bold tracking-tight">{job.title}</h1>
        <p className="mt-2 text-muted-foreground">
          {job.companyName}
          {published ? ` · Published ${published}` : ''}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {humanizeEnum(job.workMode) ? <Badge variant="secondary">{humanizeEnum(job.workMode)}</Badge> : null}
          {humanizeEnum(job.employmentType) ? <Badge variant="secondary">{humanizeEnum(job.employmentType)}</Badge> : null}
          {job.status !== 'PUBLISHED' ? <Badge variant="outline">{humanizeEnum(job.status)}</Badge> : null}
        </div>
      </header>

      {facts.length > 0 ? (
        <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label} className="flex items-start gap-2 rounded-xl border bg-card px-4 py-3 shadow-sm">
              <fact.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div>
                <dt className="text-xs text-muted-foreground">{fact.label}</dt>
                <dd className="text-sm font-medium">{fact.value}</dd>
              </div>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader>
            <CardTitle>About the role</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap text-muted-foreground">{job.description}</p>
            {skills.length > 0 ? (
              <>
                <Separator className="my-6" />
                <h2 className="text-sm font-semibold">Required skills</h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <Badge key={skill} variant="outline">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </>
            ) : null}
            {categories.length > 0 ? (
              <>
                <Separator className="my-6" />
                <h2 className="text-sm font-semibold">Categories</h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {categories.map((category) => (
                    <Badge key={category} variant="secondary">
                      {category}
                    </Badge>
                  ))}
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Apply</CardTitle>
              <CardDescription>
                {deadline ? (
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="size-3.5" aria-hidden />
                    {deadlinePassed ? 'Deadline passed: ' : 'Apply by '}
                    {deadline}
                  </span>
                ) : (
                  'Applications are open until the role is filled.'
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ApplyArea job={job} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
