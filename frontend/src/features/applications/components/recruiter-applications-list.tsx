import { Link } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ApplicationStatusBadge } from '@/features/applications/components/application-shared'
import { aiMatchLabel, formatAppliedAt } from '@/features/applications/format'
import type { ApplicationResponse } from '@/features/applications/types'
import { candidateDisplayName } from '@/features/candidate/format'
import type { ProfileResponse } from '@/features/candidate/types'
import type { JobResponse } from '@/features/jobs/types'

/** Recruiter applications table (shared by "all applications" and the
 *  per-job view). ApplicationResponse carries only ids — job titles and
 *  candidate names are resolved by the route loaders (display-only,
 *  tolerating deleted jobs/candidates). */
export function RecruiterApplicationsTable({
  applications,
  jobById,
  candidateById,
  showJob = true,
  caption,
}: {
  applications: ApplicationResponse[]
  jobById?: Map<string, JobResponse>
  candidateById?: Map<string, ProfileResponse>
  showJob?: boolean
  caption: string
}) {
  return (
    <Table>
      <TableCaption>{caption}</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Candidate</TableHead>
          {showJob ? <TableHead className="hidden md:table-cell">Job</TableHead> : null}
          <TableHead>Status</TableHead>
          <TableHead className="hidden md:table-cell">AI match</TableHead>
          <TableHead className="hidden lg:table-cell">Applied</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {applications.map((application) => {
          const candidate = candidateById?.get(application.candidateId)
          const job = jobById?.get(application.jobId)
          const aiLabel = aiMatchLabel(application.aiMatchStatus, application.aiMatchScore)
          return (
            <TableRow key={application.id}>
              <TableCell className="max-w-56">
                <div className="flex flex-col">
                  <Link
                    to="/recruiter/applications/$applicationId"
                    params={{ applicationId: application.id }}
                    className="truncate font-medium underline-offset-4 hover:underline"
                  >
                    {candidateDisplayName(candidate, application.candidateId)}
                  </Link>
                  {candidate?.professionalTitle ? (
                    <span className="truncate text-xs text-muted-foreground">{candidate.professionalTitle}</span>
                  ) : null}
                </div>
              </TableCell>
              {showJob ? (
                <TableCell className="hidden max-w-48 md:table-cell">
                  <div className="flex flex-col">
                    <span className="truncate">{job ? job.title : 'Job'}</span>
                    {job ? <span className="truncate text-xs text-muted-foreground">{job.companyName}</span> : null}
                  </div>
                </TableCell>
              ) : null}
              <TableCell>
                <ApplicationStatusBadge status={application.status} />
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {aiLabel ? <Badge variant="secondary">{aiLabel}</Badge> : <span className="text-muted-foreground">—</span>}
              </TableCell>
              <TableCell className="hidden text-muted-foreground lg:table-cell">
                {formatAppliedAt(application.appliedAt) ?? '—'}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  <Button asChild variant="ghost" size="sm">
                    <Link
                      to="/recruiter/candidates/$candidateId"
                      params={{ candidateId: application.candidateId }}
                      search={{
                        jobId: application.jobId,
                        cvDocumentId: application.cvDocumentId ?? undefined,
                      }}
                      aria-label={`View candidate profile for ${candidateDisplayName(candidate, application.candidateId)}`}
                    >
                      Profile
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to="/recruiter/applications/$applicationId"
                      params={{ applicationId: application.id }}
                      aria-label={`Review application from ${candidateDisplayName(candidate, application.candidateId)}`}
                    >
                      Review
                    </Link>
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
