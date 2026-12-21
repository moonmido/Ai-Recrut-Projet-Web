import { Link } from '@tanstack/react-router'
import { cn } from '@/lib/utils'

export type CandidateSection = 'profile' | 'cv' | 'applications' | 'ai-analysis'

export function CandidateSubnav({ active }: { active: CandidateSection }) {
  const item = (
    to: '/candidate' | '/candidate/cv' | '/candidate/my-applications' | '/candidate/ai-analysis',
    label: string,
    key: CandidateSection,
  ) => (
    <Link
      key={key}
      to={to}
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
    <nav aria-label="Candidate" className="flex w-fit flex-wrap gap-1 rounded-full border bg-card/60 p-1">
      {item('/candidate', 'Profile', 'profile')}
      {item('/candidate/cv', 'CV', 'cv')}
      {item('/candidate/my-applications', 'Applications', 'applications')}
      {item('/candidate/ai-analysis', 'AI analysis', 'ai-analysis')}
    </nav>
  )
}
