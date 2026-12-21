import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/utils'

export type AdminSection = 'overview' | 'users' | 'jobs'

export function AdminSubnav({ active }: { active: AdminSection }) {
  const item = (
    to: '/admin' | '/admin/users' | '/admin/jobs',
    label: string,
    key: AdminSection,
  ) => (
    <Link
      key={key}
      to={to}
      search={to === '/admin/jobs' ? { status: 'DRAFT' as const, page: 0 } : undefined}
      aria-current={active === key ? 'page' : undefined}
      className={cn(
        'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
        active === key
          ? 'bg-primary text-primary-foreground shadow-sm'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      {label}
    </Link>
  )

  return (
    <nav aria-label="Admin" className="flex w-fit flex-wrap gap-1 rounded-full border bg-card/60 p-1">
      {item('/admin', 'Overview', 'overview')}
      {item('/admin/users', 'Users', 'users')}
      {item('/admin/jobs', 'Jobs', 'jobs')}
    </nav>
  )
}
