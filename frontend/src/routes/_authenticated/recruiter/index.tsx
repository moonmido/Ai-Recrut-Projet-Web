import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { Briefcase, ClipboardList, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Recruiter landing: jobs (Phase 5), applications/candidates/AI matching
 *  (Phase 6). Admins also land here per backend rules; the guard accepts
 *  RECRUITER or ADMIN. */
export const Route = createFileRoute('/_authenticated/recruiter/')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'RECRUITER' && context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  component: RecruiterHome,
})

function RecruiterHome() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Recruiter</h1>
      <div className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Your jobs</CardTitle>
            <CardDescription>
              Manage your job postings — create drafts, publish them to the board, and close or delete them when they
              are filled.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/recruiter/jobs" search={{ page: 0 }}>
                <Briefcase aria-hidden /> Manage your jobs
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Applications &amp; AI matching</CardTitle>
            <CardDescription>
              Review applications to your jobs, move candidates through your pipeline, run AI matches, and see the
              top recommendations per job.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/recruiter/applications" search={{ page: 0 }}>
                <ClipboardList aria-hidden /> Review applications
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/recruiter/candidates" search={{ page: 0 }}>
                <Users aria-hidden /> Browse candidates
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
