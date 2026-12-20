import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { AdminSubnav } from '@/features/admin/components/admin-subnav'
import { AdminUsersTable } from '@/features/admin/components/admin-users-table'
import { listUsersFn } from '@/lib/admin.functions'

export const Route = createFileRoute('/_authenticated/admin/users/')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'ADMIN') throw redirect({ to: '/dashboard' })
  },
  loader: async () => {
    const result = await listUsersFn()
    if (!result.ok) {
      if (result.status === 401) throw redirect({ to: '/login' })
      throw new Error(result.details.length > 0 ? result.details.join('. ') : result.message)
    }
    return { users: result.data }
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load users</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: AdminUsersPage,
})

function AdminUsersPage() {
  const { users } = Route.useLoaderData()
  const { user } = Route.useRouteContext()
  const router = useRouter()
  const invalidate = () => router.invalidate()

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Users</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every platform account. Disabling an account blocks login (401) until it is re-enabled; you cannot
            disable your own account.
          </p>
        </div>
        <AdminSubnav active="users" />
      </div>

      <div className="mt-6">
        {users.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-start gap-3 py-8">
              <Users aria-hidden className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">No users yet. Accounts appear here after registration.</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="px-2 py-2 sm:px-4">
              <AdminUsersTable users={users} currentUserId={user.id} onChanged={invalidate} />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
