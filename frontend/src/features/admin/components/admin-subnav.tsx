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
        'rounded-md px-3 py-1.5 text-sm font-medium',
        active === key
          ? 'bg-primary text-primary-foreground'
          : 'text-muted-foreground hover:bg-accent hover:text-foreground',
      )}
    >
      {label}
    </Link>
  )

  return (
    <nav aria-label="Admin" className="flex gap-1">
      {item('/admin', 'Overview', 'overview')}
      {item('/admin/users', 'Users', 'users')}
      {item('/admin/jobs', 'Jobs', 'jobs')}
    </nav>
  )
}
