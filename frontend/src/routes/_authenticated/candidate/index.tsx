import { createFileRoute, redirect } from '@tanstack/react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Placeholder landing for the candidate area — full profile & CV UI is Phase 3. */
export const Route = createFileRoute('/_authenticated/candidate/')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'CANDIDATE') throw redirect({ to: '/dashboard' })
  },
  component: CandidateHome,
})

function CandidateHome() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Candidate</h1>
      <Card>
        <CardHeader>
          <CardTitle>Your candidate area</CardTitle>
          <CardDescription>
            Profile, CV and applications arrive in the next phases. You are signed in and your session cookies are
            working.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">Phase 3 adds your profile and CV management.</CardContent>
      </Card>
    </div>
  )
}
