import { QueryClientProvider } from '@tanstack/react-query'
import { HeadContent, Outlet, Scripts, createRootRouteWithContext } from '@tanstack/react-router'
import { AppHeader } from '@/components/layout/app-header'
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
        <AppHeader user={user} />
        <main className="flex-1">
          <Outlet />
        </main>
        <footer className="border-t py-6">
          <div className="mx-auto max-w-6xl px-4 text-sm text-muted-foreground">
            AI Recruitment Platform — decision support only; hiring decisions are made by people.
          </div>
        </footer>
      </div>
      <Toaster richColors position="top-center" />
    </QueryClientProvider>
  )
}
