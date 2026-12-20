import { Link, createFileRoute, redirect } from '@tanstack/react-router'
import { Briefcase, ClipboardList, ShieldCheck, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AdminSubnav } from '@/features/admin/components/admin-subnav'

/** Admin landing: user management and job moderation (Phase 7), plus the
 *  shared recruiter application views (admins have recruiter-like access
 *  per backend rules — guarded again on those routes). */
export const Route = createFileRoute('/_authenticated/admin/')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  component: AdminHome,
})

function AdminHome() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Admin</h1>
        <AdminSubnav active="overview" />
      </div>
      <div className="mt-6 flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users aria-hidden className="size-5" /> Users
            </CardTitle>
            <CardDescription>
              Enable or disable platform accounts. A disabled user can no longer log in until an admin re-enables
              them.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/admin/users">Manage users</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase aria-hidden className="size-5" /> Job moderation
            </CardTitle>
            <CardDescription>
              Review drafts and moderated postings. Approving publishes a job on the public board; rejecting marks
              it moderated.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to="/admin/jobs" search={{ status: 'DRAFT', page: 0 }}>
                <ShieldCheck aria-hidden /> Review job queue
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/admin/jobs" search={{ status: 'MODERATED', page: 0 }}>
                Moderated jobs
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList aria-hidden className="size-5" /> Applications
            </CardTitle>
            <CardDescription>
              Applications across all jobs use the same recruiter views — open a job from the moderation queue and
              choose Applications.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link to="/recruiter/applications" search={{ page: 0 }}>
                Review applications
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
