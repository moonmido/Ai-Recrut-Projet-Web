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

/** Recruiter-driven transitions (mirrors backend StatusTransitionValidator,
 *  minus WITHDRAWN which is the candidate's own action in this UI).
 *  ACCEPTED/REJECTED/WITHDRAWN have no outgoing transitions. */
export const RECRUITER_TRANSITIONS: Partial<Record<ApplicationStatus, readonly ApplicationStatus[]>> = {
  PENDING: ['UNDER_REVIEW', 'REJECTED'],
  UNDER_REVIEW: ['SHORTLISTED', 'INTERVIEW', 'REJECTED'],
  SHORTLISTED: ['INTERVIEW', 'ACCEPTED', 'REJECTED'],
  INTERVIEW: ['ACCEPTED', 'REJECTED'],
}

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
export const RECRUITER_APPLICATION_PAGE_SIZE = 20
export const CANDIDATE_PAGE_SIZE = 20
