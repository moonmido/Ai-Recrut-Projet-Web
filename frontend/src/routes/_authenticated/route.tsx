import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

/** Auth guard layout: requires a session (resolved in __root beforeLoad via
 *  the BFF getMe server function). Role gating happens per-section below and
 *  is UX only — the backend re-enforces ownership/roles (403). */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ context }) => {
    if (!context.user) throw redirect({ to: '/login' })
    return { user: context.user }
  },
  component: () => <Outlet />,
})
