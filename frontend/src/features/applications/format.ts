import { formatUploadedAt } from '@/features/candidate/format'
import { humanizeEnum } from '@/features/jobs/format'
import { RECRUITER_TRANSITIONS, TERMINAL_STATUSES, type ApplicationStatus } from './types'

export function applicationStatusLabel(status: string | null): string {
  return humanizeEnum(status ?? '') ?? 'Unknown'
}

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline'

export function applicationStatusVariant(status: string | null): BadgeVariant {
  switch (status) {
    case 'PENDING':
      return 'secondary'
    case 'UNDER_REVIEW':
    case 'SHORTLISTED':
    case 'INTERVIEW':
      return 'default'
    case 'ACCEPTED':
      return 'default'
    case 'REJECTED':
      return 'destructive'
    case 'WITHDRAWN':
      return 'outline'
    default:
      return 'outline'
  }
}

/** Candidates may withdraw from any non-terminal status; backend allows
 *  WITHDRAWN from PENDING/UNDER_REVIEW/SHORTLISTED/INTERVIEW only. */
export function canWithdraw(status: string | null): boolean {
  return !!status && !TERMINAL_STATUSES.includes(status as ApplicationStatus)
}

export function aiMatchLabel(status: string | null, score: number | null): string | null {
  if (score != null) return `${score}/100`
  if (status === 'UNAVAILABLE') return 'AI match unavailable'
  if (status === 'PENDING') return 'AI match pending'
  if (status === 'COMPLETED') return 'AI match completed'
  return null
}

export function formatAppliedAt(iso: string | null): string | null {
  return formatUploadedAt(iso)
}

/** Legal next statuses a recruiter may pick from `status` (empty for
 *  terminal/unknown statuses — the UI then offers no status change). */
export function recruiterNextStatuses(status: string | null): readonly ApplicationStatus[] {
  if (!status) return []
  return RECRUITER_TRANSITIONS[status as ApplicationStatus] ?? []
}
