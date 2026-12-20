import type { JobStatus } from '@/features/jobs/types'

/** Job status filter for the admin moderation queue. `ALL` omits the
 *  backend `status` param (findAll); anything else is a single-status query. */
export type AdminJobStatusFilter = 'ALL' | JobStatus

export const ADMIN_JOB_STATUS_FILTERS: AdminJobStatusFilter[] = [
  'ALL',
  'DRAFT',
  'MODERATED',
  'PUBLISHED',
  'CLOSED',
]

export const ADMIN_JOB_PAGE_SIZE = 20

/** PATCH /jobs/{id}/moderate body action (backend matches case-insensitively). */
export type ModerationAction = 'approve' | 'reject'
