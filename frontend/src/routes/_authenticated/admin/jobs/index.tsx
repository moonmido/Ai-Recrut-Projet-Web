import { Link, createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Briefcase } from 'lucide-react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AdminSubnav } from '@/features/admin/components/admin-subnav'
import { AdminJobsTable } from '@/features/admin/components/admin-jobs-table'
import { ADMIN_JOB_PAGE_SIZE, ADMIN_JOB_STATUS_FILTERS, type AdminJobStatusFilter } from '@/features/admin/types'
import { humanizeEnum } from '@/features/jobs/format'
import { cn } from '@/lib/utils'
import { listAdminJobsFn } from '@/lib/admin.functions'

const searchSchema = z.object({
  status: z.enum(['ALL', 'DRAFT', 'MODERATED', 'PUBLISHED', 'CLOSED']).catch('DRAFT'),
  page: z.coerce.number().int().min(0).catch(0),
})

export const Route = createFileRoute('/_authenticated/admin/jobs/')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  loaderDeps: ({ search: { status, page } }) => ({ status, page }),
  loader: async ({ deps: { status, page } }) => {
    const result = await listAdminJobsFn({ data: { status, page, size: ADMIN_JOB_PAGE_SIZE } })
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
      <h1 className="text-2xl font-bold tracking-tight">Could not load jobs</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: AdminJobsPage,
})

function statusLabel(status: AdminJobStatusFilter): string {
  return status === 'ALL' ? 'All jobs' : (humanizeEnum(status) ?? status)
}

function AdminJobsPage() {
  const { page } = Route.useLoaderData()
  const { status, page: currentPage } = Route.useSearch()
  const router = useRouter()
  const invalidate = () => router.invalidate()

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Job moderation</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            The queue opens on drafts. Approving publishes a job on the public board; rejecting marks it moderated.
          </p>
        </div>
        <AdminSubnav active="jobs" />
      </div>

      <nav aria-label="Job status" className="mt-6 flex flex-wrap gap-1">
        {ADMIN_JOB_STATUS_FILTERS.map((filter) => (
          <Link
            key={filter}
            to="/admin/jobs"
            search={{ status: filter, page: 0 }}
            aria-current={status === filter ? 'page' : undefined}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm font-medium',
              status === filter
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            {statusLabel(filter)}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {page.content.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-3 py-8">
              <Briefcase aria-hidden className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {currentPage === 0
                  ? `No ${status === 'ALL' ? '' : `${statusLabel(status).toLowerCase()} `}jobs right now.`
                  : 'No more jobs on this page.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="px-2 py-2 sm:px-4">
              <AdminJobsTable jobs={page.content} onChanged={invalidate} />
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
              <Link to="/admin/jobs" search={{ status, page: currentPage - 1 }}>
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
              <Link to="/admin/jobs" search={{ status, page: currentPage + 1 }}>
                Next <ArrowRight aria-hidden />
              </Link>
            )}
          </Button>
        </nav>
      ) : null}
    </div>
  )
}
