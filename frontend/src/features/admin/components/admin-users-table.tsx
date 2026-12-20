import * as React from 'react'
import { Ban, CheckCircle2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Role, UserResponse } from '@/features/auth/types'
import { formatDate } from '@/features/jobs/format'
import { setUserEnabledFn } from '@/lib/admin.functions'

function roleVariant(role: Role): 'default' | 'secondary' | 'outline' {
  if (role === 'ADMIN') return 'default'
  if (role === 'RECRUITER') return 'secondary'
  return 'outline'
}

function failureMessage(status: number, message: string, details: string[]): string {
  const base = details.length > 0 ? details.join('. ') : message
  if (status === 403) return `${base} Admin access required.`
  if (status === 404) return 'This user no longer exists.'
  return base || 'Something went wrong. Please try again.'
}

export function AdminUsersTable({
  users,
  currentUserId,
  onChanged,
}: {
  users: UserResponse[]
  currentUserId: string
  onChanged: () => void | Promise<void>
}) {
  const [busyId, setBusyId] = React.useState<string | null>(null)

  const run = async (user: UserResponse, enabled: boolean) => {
    setBusyId(user.id)
    try {
      const result = await setUserEnabledFn({ data: { userId: user.id, enabled } })
      if (!result.ok) {
        toast.error(failureMessage(result.status, result.message, result.details))
        return
      }
      toast.success(enabled ? `${user.email} enabled` : `${user.email} disabled — they can no longer log in`)
      await onChanged()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Table>
      <TableCaption>All platform users. Disabling an account blocks login until it is re-enabled.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="hidden md:table-cell">Created</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => {
          const busy = busyId === user.id
          const isSelf = user.id === currentUserId
          const nextEnabled = !user.enabled
          return (
            <TableRow key={user.id}>
              <TableCell className="max-w-56">
                <span className="flex items-center gap-2">
                  <span className="truncate font-medium">{user.email}</span>
                  {isSelf ? (
                    <Badge variant="outline" className="shrink-0">
                      You
                    </Badge>
                  ) : null}
                </span>
              </TableCell>
              <TableCell>
                <Badge variant={roleVariant(user.role)}>{user.role}</Badge>
              </TableCell>
              <TableCell>
                {user.enabled ? (
                  <Badge variant="secondary">Enabled</Badge>
                ) : (
                  <Badge variant="destructive">Disabled</Badge>
                )}
              </TableCell>
              <TableCell className="hidden text-muted-foreground md:table-cell">
                {formatDate(user.createdAt) ?? '—'}
              </TableCell>
              <TableCell>
                <div className="flex items-center justify-end">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant={nextEnabled ? 'outline' : 'ghost'}
                        size="sm"
                        className={nextEnabled ? undefined : 'text-destructive hover:text-destructive'}
                        disabled={busy || (isSelf && !nextEnabled)}
                        aria-label={`${nextEnabled ? 'Enable' : 'Disable'} ${user.email}`}
                        title={isSelf && !nextEnabled ? 'You cannot disable your own account' : undefined}
                      >
                        {busy ? (
                          <Loader2 aria-hidden className="animate-spin" />
                        ) : nextEnabled ? (
                          <CheckCircle2 aria-hidden />
                        ) : (
                          <Ban aria-hidden />
                        )}
                        {nextEnabled ? 'Enable' : 'Disable'}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>{nextEnabled ? 'Enable this account?' : 'Disable this account?'}</AlertDialogTitle>
                        <AlertDialogDescription>
                          {nextEnabled
                            ? `${user.email} will be able to log in again.`
                            : `${user.email} will no longer be able to log in. Their existing data is kept.`}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={(e) => {
                            e.preventDefault()
                            void run(user, nextEnabled)
                          }}
                          disabled={busy}
                        >
                          {busy ? (nextEnabled ? 'Enabling…' : 'Disabling…') : nextEnabled ? 'Enable account' : 'Disable account'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
