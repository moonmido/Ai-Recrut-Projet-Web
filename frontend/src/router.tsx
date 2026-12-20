import { QueryClient } from '@tanstack/react-query'
import { Link, createRouter } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import type { UserResponse } from '@/features/auth/types'
import { routeTree } from './routeTree.gen'

function RootNotFound() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-2 text-muted-foreground">This page may have been removed or the link is incorrect.</p>
      <Button asChild variant="outline" className="mt-4">
        <Link to="/">Back to home</Link>
      </Button>
    </div>
  )
}

export interface RouterContext {
  queryClient: QueryClient
  user: UserResponse | null
}

export function getRouter() {
  const queryClient = new QueryClient()
  return createRouter({
    routeTree,
    context: { queryClient, user: null } satisfies RouterContext,
    defaultNotFoundComponent: RootNotFound,
    defaultPreload: 'intent',
    scrollRestoration: true,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
