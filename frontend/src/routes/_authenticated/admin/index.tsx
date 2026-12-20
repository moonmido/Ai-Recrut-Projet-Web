import { createFileRoute, redirect } from '@tanstack/react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Placeholder landing for the admin area — user/job moderation is Phase 7. */
export const Route = createFileRoute('/_authenticated/admin/')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  component: AdminHome,
})

function AdminHome() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">Admin</h1>
      <Card>
        <CardHeader>
          <CardTitle>Administration</CardTitle>
          <CardDescription>User management and job moderation arrive in Phase 7.</CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">You are signed in as an administrator.</CardContent>
      </Card>
    </div>
  )
}
