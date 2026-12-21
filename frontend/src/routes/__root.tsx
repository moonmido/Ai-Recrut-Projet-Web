import { QueryClientProvider } from '@tanstack/react-query'
import { HeadContent, Link, Outlet, Scripts, createRootRouteWithContext } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { AppHeader } from '@/components/layout/app-header'
import { EmptyState, ErrorState } from '@/components/state'
import { themeInitScript } from '@/components/theme-toggle'
import { Toaster } from '@/components/ui/sonner'
import { getMeFn } from '@/lib/auth.functions'
import type { RouterContext } from '@/router'
import appCss from '@/styles/globals.css?url'

export const Route = createRootRouteWithContext<RouterContext>()({
  // Session is resolved on every navigation via the BFF (cookie round-trip);
  // anonymous users get `null` without a gateway call.
  beforeLoad: async () => ({ user: await getMeFn() }),
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'AI Recruitment Platform' },
      { name: 'description', content: 'AI-assisted recruitment: candidate profiles, jobs and applications.' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
  // Root-level fallbacks: unknown URLs and unhandled route errors land here
  // instead of a blank page. Routes with loaders override these with
  // page-specific titles.
  notFoundComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <EmptyState
        title="Page not found"
        description="The page you are looking for does not exist or may have moved."
      >
        <Button asChild variant="outline">
          <Link to="/">Back to home</Link>
        </Button>
      </EmptyState>
    </div>
  ),
  errorComponent: ({ error, reset }) => (
    <div className="mx-auto max-w-6xl px-4 py-16">
      <ErrorState title="Something went wrong" error={error} onRetry={reset} />
    </div>
  ),
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function RootComponent() {
  const { queryClient, user } = Route.useRouteContext()
  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex min-h-screen flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <AppHeader user={user} />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </main>
        <footer className="mt-8 border-t border-border/70 py-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span className="font-medium text-foreground">AI Recruitment Platform</span>
            <span>Decision support only — hiring decisions are made by people.</span>
          </div>
        </footer>
      </div>
      <Toaster richColors position="top-center" />
    </QueryClientProvider>
  )
}
