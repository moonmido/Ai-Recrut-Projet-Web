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
    <nav aria-label="Recruiter" className="flex w-fit flex-wrap gap-1 rounded-full border bg-card/60 p-1">
      {item('/recruiter/jobs', 'Jobs', 'jobs')}
      {item('/recruiter/applications', 'Applications', 'applications')}
      {item('/recruiter/candidates', 'Candidates', 'candidates')}
    </nav>
  )
}
