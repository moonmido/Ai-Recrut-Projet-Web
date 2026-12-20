import { Link, createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Briefcase } from 'lucide-react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { JobFormDialog } from '@/features/jobs/components/job-form-dialog'
import { RecruiterJobsTable } from '@/features/jobs/components/recruiter-jobs-table'
import { RECRUITER_JOB_PAGE_SIZE } from '@/features/jobs/types'
import { RecruiterSubnav } from '@/features/recruiter/components/recruiter-subnav'
import { listMyJobsFn } from '@/lib/jobs.functions'

const searchSchema = z.object({
  page: z.coerce.number().int().min(0).catch(0),
})

export const Route = createFileRoute('/_authenticated/recruiter/jobs/')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'RECRUITER' && context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: async ({ deps: { page } }) => {
    const result = await listMyJobsFn({ data: { page, size: RECRUITER_JOB_PAGE_SIZE } })
    if (!result.ok) {
      if (result.status === 401) throw redirect({ to: '/login' })
      throw new Error(result.details.length > 0 ? result.details.join('. ') : result.message)
    }
    return { page: result.data }
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load your jobs</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: RecruiterJobsPage,
})

function RecruiterJobsPage() {
  const { page } = Route.useLoaderData()
  const { page: currentPage } = Route.useSearch()
  const router = useRouter()
  const invalidate = () => router.invalidate()

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Your jobs</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Drafts, published postings and closed jobs — publish a draft to make it visible on the job board.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <RecruiterSubnav active="jobs" />
          <JobFormDialog onSaved={invalidate} />
        </div>
      </div>

      <div className="mt-6">
        {page.content.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-3 py-8">
              <Briefcase aria-hidden className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                You have not posted any jobs yet. Create your first draft — you can use the AI assistant in the form
                to draft the description.
              </p>
              <JobFormDialog onSaved={invalidate} />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="px-2 py-2 sm:px-4">
              <RecruiterJobsTable jobs={page.content} onChanged={invalidate} />
            </CardContent>
          </Card>
        )}
      </div>

      {page.totalPages > 1 ? (
        <nav aria-label="Jobs pages" className="mt-6 flex items-center justify-between">
          <Button asChild variant="outline" disabled={page.first} aria-disabled={page.first}>
            {page.first ? (
              <span>
                <ArrowLeft aria-hidden /> Previous
              </span>
            ) : (
              <Link to="/recruiter/jobs" search={{ page: currentPage - 1 }}>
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
              <Link to="/recruiter/jobs" search={{ page: currentPage + 1 }}>
                Next <ArrowRight aria-hidden />
              </Link>
            )}
          </Button>
        </nav>
      ) : null}
    </div>
  )
}
