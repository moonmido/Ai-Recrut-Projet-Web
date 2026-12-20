import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, Users } from 'lucide-react'
import { z } from 'zod'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { CANDIDATE_PAGE_SIZE } from '@/features/applications/types'
import { candidateDisplayName } from '@/features/candidate/format'
import { RecruiterSubnav } from '@/features/recruiter/components/recruiter-subnav'
import { listCandidatesFn } from '@/lib/candidate.functions'

const searchSchema = z.object({
  page: z.coerce.number().int().min(0).catch(0),
})

export const Route = createFileRoute('/_authenticated/recruiter/candidates/')({
  validateSearch: searchSchema,
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'RECRUITER' && context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  loaderDeps: ({ search: { page } }) => ({ page }),
  loader: async ({ deps: { page } }) => {
    const result = await listCandidatesFn({ data: { page, size: CANDIDATE_PAGE_SIZE } })
    if (!result.ok) {
      if (result.status === 401) throw redirect({ to: '/login' })
      throw new Error(result.details.length > 0 ? result.details.join('. ') : result.message)
    }
    return result.data
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load candidates</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: CandidatesPage,
})

function CandidatesPage() {
  const { candidates, page, hasMore } = Route.useLoaderData()

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Candidates</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every candidate on the platform, a page at a time. The backend offers no filters or totals here, so this
            is a simple pager — open a profile to review experience, education and skills. Contact details are hidden
            from recruiters.
          </p>
        </div>
        <RecruiterSubnav active="candidates" />
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {candidates.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-3 py-8">
              <Users aria-hidden className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {page === 0
                  ? 'No candidate profiles yet. Candidates appear here after they register.'
                  : 'No more candidates on this page.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          candidates.map((candidate) => (
            <Card key={candidate.id}>
              <CardContent className="flex flex-col gap-3 py-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to="/recruiter/candidates/$candidateId"
                      params={{ candidateId: candidate.id }}
                      search={{ jobId: undefined, cvDocumentId: undefined }}
                      className="font-medium underline-offset-4 hover:underline"
                    >
                      {candidateDisplayName(candidate, candidate.id)}
                    </Link>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {[candidate.professionalTitle, candidate.yearsExperience != null ? `${candidate.yearsExperience} yrs experience` : null]
                        .filter(Boolean)
                        .join(' · ') || 'No title yet'}
                    </p>
                  </div>
                  {candidate.profileCompletion != null ? (
                    <Badge variant="outline">{candidate.profileCompletion}% profile</Badge>
                  ) : null}
                </div>
                {candidate.summary ? (
                  <p className="line-clamp-2 text-sm whitespace-pre-wrap text-muted-foreground">{candidate.summary}</p>
                ) : null}
                {(candidate.skills ?? []).length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {(candidate.skills ?? []).slice(0, 8).map((skill) => (
                      <Badge key={skill.id} variant="secondary">
                        {skill.skill}
                      </Badge>
                    ))}
                    {(candidate.skills ?? []).length > 8 ? (
                      <Badge variant="outline">+{(candidate.skills ?? []).length - 8} more</Badge>
                    ) : null}
                  </div>
                ) : null}
                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span>{(candidate.experiences ?? []).length} experience{(candidate.experiences ?? []).length === 1 ? '' : 's'}</span>
                  <span aria-hidden>·</span>
                  <span>{(candidate.educations ?? []).length} education{(candidate.educations ?? []).length === 1 ? '' : 's'}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <nav aria-label="Candidates pages" className="mt-6 flex items-center justify-between">
        <Button asChild variant="outline" disabled={page === 0} aria-disabled={page === 0}>
          {page === 0 ? (
            <span>
              <ArrowLeft aria-hidden /> Previous
            </span>
          ) : (
            <Link to="/recruiter/candidates" search={{ page: page - 1 }}>
              <ArrowLeft aria-hidden /> Previous
            </Link>
          )}
        </Button>
        <span className="text-sm text-muted-foreground">Page {page + 1}</span>
        <Button asChild variant="outline" disabled={!hasMore} aria-disabled={!hasMore}>
          {hasMore ? (
            <Link to="/recruiter/candidates" search={{ page: page + 1 }}>
              Next <ArrowRight aria-hidden />
            </Link>
          ) : (
            <span>
              Next <ArrowRight aria-hidden />
            </span>
          )}
        </Button>
      </nav>
    </div>
  )
}
