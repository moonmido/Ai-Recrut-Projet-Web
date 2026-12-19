import { Link, createFileRoute } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { JobCard } from '@/features/jobs/components/job-card'
import { JobListSkeleton } from '@/features/jobs/components/job-list-skeleton'
import { JobSearchForm } from '@/features/jobs/components/job-search-form'
import { jobSearchSchema } from '@/features/jobs/schemas'
import { listPublishedJobsFn } from '@/lib/jobs.functions'

export const Route = createFileRoute('/jobs/')({
  validateSearch: jobSearchSchema,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const result = await listPublishedJobsFn({ data: deps })
    if (!result.ok) throw new Error(result.message)
    return result
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <SkeletonForm />
      <JobListSkeleton />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Jobs unavailable</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'We could not load jobs right now. Please try again in a moment.'}
      </p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/jobs" search={{ page: 0 }}>
          Try again
        </Link>
      </Button>
    </div>
  ),
  component: JobsPage,
})

function SkeletonForm() {
  return (
    <div className="mb-6 rounded-xl border bg-card p-4 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex flex-col gap-2">
            <div className="bg-accent h-4 w-20 animate-pulse rounded-md" />
            <div className="bg-accent h-9 w-full animate-pulse rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}

function JobsPage() {
  const search = Route.useSearch()
  const { jobs, page, hasMore } = Route.useLoaderData()

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Browse jobs</h1>
      <p className="mt-2 text-muted-foreground">Published openings from recruiters on the platform.</p>

      <div className="mt-6">
        <JobSearchForm search={search} />
      </div>

      <section aria-label="Job results" className="mt-8">
        {jobs.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-16 text-center shadow-sm">
            <SearchX className="size-10 text-muted-foreground" aria-hidden />
            <h2 className="text-lg font-semibold">No jobs match your search</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Try removing a filter or two — some filters (like salary) only narrow the current page of results.
            </p>
            <Button asChild variant="outline">
              <Link to="/jobs" search={{ page: 0 }}>
                Clear all filters
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              Showing {jobs.length} job{jobs.length === 1 ? '' : 's'} on this page
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>

            {/* Simple pager: backend totals are pre-filter counts, so
                Next is enabled only when the raw page came back full. */}
            <nav aria-label="Job pages" className="mt-8 flex items-center justify-between">
              {page > 0 ? (
                <Button asChild variant="outline">
                  <Link to="/jobs" search={{ ...search, page: page - 1 }}>
                    <ChevronLeft aria-hidden /> Previous
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  <ChevronLeft aria-hidden /> Previous
                </Button>
              )}
              <span className="text-sm text-muted-foreground">Page {page + 1}</span>
              {hasMore ? (
                <Button asChild variant="outline">
                  <Link to="/jobs" search={{ ...search, page: page + 1 }}>
                    Next <ChevronRight aria-hidden />
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" disabled>
                  Next <ChevronRight aria-hidden />
                </Button>
              )}
            </nav>
          </>
        )}
      </section>
    </div>
  )
}
