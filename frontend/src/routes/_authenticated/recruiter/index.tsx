import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { Briefcase } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Recruiter landing. Job management lives at /recruiter/jobs (Phase 5);
 *  application review and candidate search arrive in Phase 6.
 *  Admins also land here per backend rules; the guard accepts RECRUITER or ADMIN. */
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
      <Card>
        <CardHeader>
          <CardTitle>Your recruiter area</CardTitle>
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
    </div>
  )
}
