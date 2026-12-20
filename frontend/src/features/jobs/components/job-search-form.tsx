import * as React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { JobSearch } from '../schemas'
import { EMPLOYMENT_TYPES, WORK_MODES } from '../types'
import { humanizeEnum } from '../format'

const ANY = 'ANY'

type SearchValues = {
  q: string
  location: string
  workMode: string
  employmentType: string
  skill: string
  minSalary: string
  maxSalary: string
}

function toValues(search: JobSearch): SearchValues {
  return {
    q: search.q ?? '',
    location: search.location ?? '',
    workMode: search.workMode ?? ANY,
    employmentType: search.employmentType ?? ANY,
    skill: search.skill ?? '',
    minSalary: search.minSalary != null ? String(search.minSalary) : '',
    maxSalary: search.maxSalary != null ? String(search.maxSalary) : '',
  }
}

function hasFilters(values: SearchValues): boolean {
  return (
    values.q !== '' ||
    values.location !== '' ||
    values.skill !== '' ||
    values.minSalary !== '' ||
    values.maxSalary !== '' ||
    values.workMode !== ANY ||
    values.employmentType !== ANY
  )
}

export function JobSearchForm({ search }: { search: JobSearch }) {
  const navigate = useNavigate()
  const [values, setValues] = React.useState<SearchValues>(() => toValues(search))
  const [salaryError, setSalaryError] = React.useState<string | null>(null)

  // Keep the form in sync when navigating back/forward or clearing via the pager.
  React.useEffect(() => {
    setValues(toValues(search))
  }, [search])

  const set = (key: keyof SearchValues) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const minSalary = values.minSalary.trim() === '' ? undefined : Number(values.minSalary)
    const maxSalary = values.maxSalary.trim() === '' ? undefined : Number(values.maxSalary)
    if (
      (minSalary != null && (Number.isNaN(minSalary) || minSalary < 0)) ||
      (maxSalary != null && (Number.isNaN(maxSalary) || maxSalary < 0)) ||
      (minSalary != null && maxSalary != null && minSalary > maxSalary)
    ) {
      setSalaryError('Enter a valid salary range: minimum must not exceed maximum.')
      return
    }
    setSalaryError(null)
    void navigate({
      to: '/jobs',
      search: {
        q: values.q.trim() || undefined,
        location: values.location.trim() || undefined,
        workMode: values.workMode !== ANY ? (values.workMode as JobSearch['workMode']) : undefined,
        employmentType:
          values.employmentType !== ANY ? (values.employmentType as JobSearch['employmentType']) : undefined,
        skill: values.skill.trim() || undefined,
        minSalary,
        maxSalary,
        page: 0,
      },
    })
  }

  const handleClear = () => {
    setSalaryError(null)
    setValues(toValues({ page: 0 }))
    void navigate({ to: '/jobs', search: { page: 0 } })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-sm" noValidate>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="job-search-q">Keyword</Label>
          <Input id="job-search-q" placeholder="Title, company…" value={values.q} onChange={set('q')} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="job-search-location">Location</Label>
          <Input id="job-search-location" placeholder="City or area" value={values.location} onChange={set('location')} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="job-search-skill">Skill</Label>
          <Input id="job-search-skill" placeholder="e.g. React" value={values.skill} onChange={set('skill')} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="job-search-workmode">Work mode</Label>
          <Select value={values.workMode} onValueChange={(value) => setValues((c) => ({ ...c, workMode: value }))}>
            <SelectTrigger id="job-search-workmode">
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any</SelectItem>
              {WORK_MODES.map((mode) => (
                <SelectItem key={mode} value={mode}>
                  {humanizeEnum(mode)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="job-search-employment">Employment type</Label>
          <Select
            value={values.employmentType}
            onValueChange={(value) => setValues((c) => ({ ...c, employmentType: value }))}
          >
            <SelectTrigger id="job-search-employment">
              <SelectValue placeholder="Any" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ANY}>Any</SelectItem>
              {EMPLOYMENT_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {humanizeEnum(type)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="job-search-min-salary">Min salary</Label>
          <Input
            id="job-search-min-salary"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="e.g. 80000"
            value={values.minSalary}
            onChange={set('minSalary')}
            aria-invalid={!!salaryError}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="job-search-max-salary">Max salary</Label>
          <Input
            id="job-search-max-salary"
            type="number"
            min="0"
            inputMode="numeric"
            placeholder="e.g. 150000"
            value={values.maxSalary}
            onChange={set('maxSalary')}
            aria-invalid={!!salaryError}
          />
        </div>
      </div>

      {salaryError ? (
        <p role="alert" className="text-sm text-destructive">
          {salaryError}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit">
          <Search aria-hidden /> Search jobs
        </Button>
        {hasFilters(values) ? (
          <Button type="button" variant="outline" onClick={handleClear}>
            <X aria-hidden /> Clear filters
          </Button>
        ) : null}
      </div>
    </form>
  )
}
