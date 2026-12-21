import { Link } from '@tanstack/react-router'
import { Banknote, CalendarClock, MapPin } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDate, formatSalary, humanizeEnum } from '../format'
import type { JobResponse } from '../types'

const MAX_SKILLS_SHOWN = 4

export function JobCard({ job }: { job: JobResponse }) {
  const salary = formatSalary(job)
  const deadline = formatDate(job.applicationDeadline)
  const skills = job.requiredSkills ?? []

  return (
    <Card className="h-full transition duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5">
      <CardHeader>
        <CardTitle>
          <Link to="/jobs/$jobId" params={{ jobId: job.id }} className="transition-colors hover:text-primary">
            {job.title}
          </Link>
        </CardTitle>
        <CardDescription>
          {job.companyName}
          {job.location ? ` · ${job.location}` : ''}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3 text-sm text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {job.location ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden /> {job.location}
            </span>
          ) : null}
          {salary ? (
            <span className="inline-flex items-center gap-1">
              <Banknote className="size-3.5" aria-hidden /> {salary}
            </span>
          ) : null}
          {deadline ? (
            <span className="inline-flex items-center gap-1">
              <CalendarClock className="size-3.5" aria-hidden /> Apply by {deadline}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {humanizeEnum(job.workMode) ? <Badge variant="secondary">{humanizeEnum(job.workMode)}</Badge> : null}
          {humanizeEnum(job.employmentType) ? <Badge variant="secondary">{humanizeEnum(job.employmentType)}</Badge> : null}
          {skills.slice(0, MAX_SKILLS_SHOWN).map((skill) => (
            <Badge key={skill} variant="outline">
              {skill}
            </Badge>
          ))}
          {skills.length > MAX_SKILLS_SHOWN ? (
            <Badge variant="outline">+{skills.length - MAX_SKILLS_SHOWN} more</Badge>
          ) : null}
        </div>
      </CardContent>
      <CardFooter>
        <Button asChild variant="outline" className="w-full">
          <Link to="/jobs/$jobId" params={{ jobId: job.id }}>
            View details
          </Link>
        </Button>
      </CardFooter>
    </Card>
  )
}
