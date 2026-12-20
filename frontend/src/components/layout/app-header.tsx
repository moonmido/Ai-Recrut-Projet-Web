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
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <Briefcase className="size-5" />
          <span>AI Recruitment</span>
        </Link>

        <nav className="hidden items-center gap-4 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-sm text-muted-foreground hover:text-foreground"
              activeProps={{ 'aria-current': 'page', className: 'text-sm font-medium text-foreground' }}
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
                <Button variant="ghost" size="icon" aria-label="Account menu">
                  <Avatar>
                    <AvatarFallback>{initials(user.email)}</AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>
                  <div className="flex flex-col">
                    <span>{user.email}</span>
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
              <Button variant="ghost" asChild className="hidden md:inline-flex">
                <Link to="/login">Log in</Link>
              </Button>
              <Button asChild className="hidden md:inline-flex">
                <Link to="/register">Register</Link>
              </Button>
            </>
          )}

          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-64 p-4">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <nav className="flex flex-col gap-2 pt-8">
                {navLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="text-sm"
                    activeProps={{ 'aria-current': 'page', className: 'text-sm font-medium' }}
                  >
                    {link.label}
                  </Link>
                ))}
                {user ? (
                  <Button variant="outline" onClick={handleLogout}>
                    <LogOut /> Log out ({user.email})
                  </Button>
                ) : (
                  <>
                    <Button variant="outline" asChild>
                      <Link to="/login">Log in</Link>
                    </Button>
                    <Button asChild>
                      <Link to="/register">Register</Link>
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
