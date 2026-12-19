/** Mirror of backend application-service DTOs (ApplicationDtos).
 *  status/aiMatchStatus are plain strings in the backend. Instants arrive
 *  as ISO strings. `aiMatchScore`/`aiMatchSummary` are null when the
 *  inline AI match did not complete (aiMatchStatus UNAVAILABLE/PENDING) —
 *  the application is still created in that case. */

export const APPLICATION_STATUSES = [
  'PENDING',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

/** Terminal statuses: no further transitions (incl. candidate withdraw). */
export const TERMINAL_STATUSES: ApplicationStatus[] = ['ACCEPTED', 'REJECTED', 'WITHDRAWN']

export interface ApplicationResponse {
  id: string
  jobId: string
  candidateId: string
  recruiterId: string
  status: string
  coverLetter: string | null
  cvDocumentId: string | null
  aiMatchScore: number | null
  aiMatchSummary: string | null
  aiMatchStatus: string | null
  appliedAt: string
  updatedAt: string
}

export interface StatusHistoryResponse {
  id: string
  oldStatus: string | null
  newStatus: string
  changedBy: string | null
  note: string | null
  changedAt: string
}

export const APPLICATION_PAGE_SIZE = 20
