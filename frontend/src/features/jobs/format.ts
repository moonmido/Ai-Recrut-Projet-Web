import type { JobResponse } from './types'

/** "FULL_TIME" -> "Full time", "ONSITE" -> "Onsite" */
export function humanizeEnum(value: string | null): string | null {
  if (!value) return null
  const words = value.toLowerCase().replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function formatDate(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function amount(value: number): string {
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)
}

/** "120,000 – 150,000 DZD", "From 120,000 DZD", "Up to 150,000 DZD", or null. */
export function formatSalary(job: Pick<JobResponse, 'minSalary' | 'maxSalary' | 'currency'>): string | null {
  const currency = job.currency ?? 'DZD'
  if (job.minSalary != null && job.maxSalary != null) return `${amount(job.minSalary)} – ${amount(job.maxSalary)} ${currency}`
  if (job.minSalary != null) return `From ${amount(job.minSalary)} ${currency}`
  if (job.maxSalary != null) return `Up to ${amount(job.maxSalary)} ${currency}`
  return null
}

export function jobStatusLabel(status: string): string {
  return humanizeEnum(status) ?? status
}

export function jobStatusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (status) {
    case 'PUBLISHED':
      return 'default'
    case 'CLOSED':
      return 'secondary'
    case 'MODERATED':
      return 'destructive'
    default:
      return 'outline'
  }
}

/** The backend has no state guard on publish/close, so the UI disables
 *  nonsensical actions: publish only from DRAFT/CLOSED/MODERATED, close
 *  only a live posting. */
export function canPublishJob(status: string): boolean {
  return status === 'DRAFT' || status === 'CLOSED' || status === 'MODERATED'
}

export function canCloseJob(status: string): boolean {
  return status === 'PUBLISHED'
}

export function isDeadlinePassed(job: Pick<JobResponse, 'applicationDeadline'>, now = new Date()): boolean {
  if (!job.applicationDeadline) return false
  const deadline = new Date(job.applicationDeadline)
  return !Number.isNaN(deadline.getTime()) && deadline.getTime() < now.getTime()
}
