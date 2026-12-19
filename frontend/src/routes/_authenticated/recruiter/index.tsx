import { createFileRoute, redirect } from '@tanstack/react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Placeholder landing for the recruiter area — job management is Phase 5.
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
            Job posting and application review arrive in the next phases. You are signed in and your session cookies
            are working.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">Phase 5 adds job management.</CardContent>
      </Card>
    </div>
  )
}
