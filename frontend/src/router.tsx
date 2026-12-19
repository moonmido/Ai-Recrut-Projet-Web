import { QueryClient } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import type { UserResponse } from '@/features/auth/types'
import { routeTree } from './routeTree.gen'

export interface RouterContext {
  queryClient: QueryClient
  user: UserResponse | null
}

export function getRouter() {
  const queryClient = new QueryClient()
  return createRouter({
    routeTree,
    context: { queryClient, user: null } satisfies RouterContext,
    defaultPreload: 'intent',
    scrollRestoration: true,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
