/** Mirror of backend job-service DTOs (JobDtos.JobResponse).
 *  workMode / employmentType / status are plain strings in the backend
 *  (no enums) — these unions reflect the documented values only. */

export const WORK_MODES = ['ONSITE', 'HYBRID', 'REMOTE'] as const
export type WorkMode = (typeof WORK_MODES)[number]

export const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'] as const
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number]

export type JobStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'MODERATED'

export interface JobResponse {
  id: string
  recruiterId: string
  companyName: string
  title: string
  description: string
  location: string | null
  workMode: string | null
  employmentType: string | null
  /** Backend serialises BigDecimal as a JSON number. */
  minSalary: number | null
  maxSalary: number | null
  currency: string | null
  minExperienceYears: number | null
  educationLevel: string | null
  status: string
  applicationDeadline: string | null
  publishedAt: string | null
  createdAt: string
  requiredSkills: string[]
  categories: string[]
}

/** Spring Page<T> envelope. NOTE: `totalElements` is the PRE-filter count
 *  (backend pages first, filters in memory after) — never trust it for the
 *  public board; use the returned items and a full-page heuristic instead. */
export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first: boolean
  last: boolean
}

export const JOB_PAGE_SIZE = 12

export const RECRUITER_JOB_PAGE_SIZE = 20
