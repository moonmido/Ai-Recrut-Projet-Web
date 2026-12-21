import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { Briefcase, LogOut, Menu } from 'lucide-react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { ThemeToggle } from '@/components/theme-toggle'
import type { UserResponse } from '@/features/auth/types'
import { logoutFn } from '@/lib/auth.functions'

function initials(email: string) {
  return email.slice(0, 2).toUpperCase()
}

export function AppHeader({ user }: { user: UserResponse | null }) {
  const navigate = useNavigate()
  const router = useRouter()

  const handleLogout = async () => {
    await logoutFn()
    await router.invalidate()
    toast.success('Logged out')
    await navigate({ to: '/login' })
  }

  const navLinks = [{ label: 'Jobs', to: '/jobs' as const }, ...(user ? [{ label: 'Dashboard', to: '/dashboard' as const }] : [])]

  return (
    <header className="sticky top-0 z-40 mx-auto w-full max-w-6xl px-4 pt-4 pb-3 sm:pt-5">
      <div className="glass flex h-16 items-center justify-between gap-4 rounded-full px-3 shadow-sm sm:px-5">
        <Link to="/" className="group flex items-center gap-2.5 font-semibold">
          <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-olive to-brand-ink text-brand-cream shadow-sm transition-transform duration-300 group-hover:scale-105">
            <Briefcase className="size-4.5" aria-hidden />
          </span>
          <span className="flex flex-col gap-0.5">
            <span className="text-[15px] font-semibold leading-none tracking-tight">AI Recruitment</span>
            <span className="text-[9px] font-medium uppercase leading-none tracking-[0.16em] text-muted-foreground">
              Talent, matched
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border bg-card/60 p-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="rounded-full px-4 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ 'aria-current': 'page', className: 'bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground' }}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu">
                  <Avatar className="ring-primary/30 ring-2">
                    <AvatarFallback className="bg-primary/10 text-primary">{initials(user.email)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl">
                <DropdownMenuLabel>
                  <div className="flex flex-col gap-0.5">
                    <span className="truncate">{user.email}</span>
                    <span className="text-xs font-normal text-muted-foreground capitalize">
                      {user.role.toLowerCase()}
                    </span>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuItem onSelect={() => navigate({ to: '/dashboard' })}>Dashboard</DropdownMenuItem>
                <DropdownMenuItem onSelect={handleLogout}>
                  <LogOut /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" asChild className="hidden rounded-full md:inline-flex">
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild className="hidden rounded-full md:inline-flex">
                <Link to="/register">Get started</Link>
              </Button>
            </>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full md:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 p-5">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <nav className="flex flex-col gap-2 pt-10">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                    activeProps={{ 'aria-current': 'page', className: 'bg-accent font-medium text-foreground' }}
                  >
                    {link.label}
                  </Link>
                ))}
                {user ? (
                  <Button variant="outline" onClick={handleLogout} className="mt-2">
                    <LogOut /> Log out ({user.email})
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" asChild className="mt-2">
                      <Link to="/login">Log in</Link>
                    </Button>
                    <Button asChild>
                      <Link to="/register">Get started</Link>
                    </Button>
                  </>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
