import { createFileRoute, redirect } from '@tanstack/react-router'
import type { Role } from '@/features/auth/types'

const ROLE_HOME: Record<Role, '/candidate' | '/recruiter' | '/admin'> = {
  CANDIDATE: '/candidate',
  RECRUITER: '/recruiter',
  ADMIN: '/admin',
}

/** Role redirector: /dashboard itself renders nothing, it forwards by role. */
export const Route = createFileRoute('/_authenticated/dashboard')({
  beforeLoad: ({ context }) => {
    throw redirect({ to: ROLE_HOME[context.user.role] })
  },
})
