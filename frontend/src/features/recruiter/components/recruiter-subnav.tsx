import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/utils'

export type RecruiterSection = 'jobs' | 'applications' | 'candidates'

export function RecruiterSubnav({ active }: { active: RecruiterSection }) {
  const item = (
    to: '/recruiter/jobs' | '/recruiter/applications' | '/recruiter/candidates',
    label: string,
    key: RecruiterSection,
  ) => (
    <Link
      key={key}
      to={to}
      search={to === '/recruiter/jobs' ? { page: 0 } : { page: 0 }}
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
    <nav aria-label="Recruiter" className="flex gap-1">
      {item('/recruiter/jobs', 'Jobs', 'jobs')}
      {item('/recruiter/applications', 'Applications', 'applications')}
      {item('/recruiter/candidates', 'Candidates', 'candidates')}
    </nav>
  )
}
