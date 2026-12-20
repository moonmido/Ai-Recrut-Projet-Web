/** Mirror of backend candidate-service DTOs (CandidateDtos).
 *  Dates are plain strings in the backend (no @JsonFormat) — kept as strings.
 *  `profileCompletion` is only recomputed on profile PUT, so it can be stale
 *  after sub-item adds/deletes until the next save. */

export interface EducationResponse {
  id: string
  school: string | null
  degree: string | null
  field: string | null
  startDate: string | null
  endDate: string | null
  description: string | null
}

export interface ExperienceResponse {
  id: string
  company: string | null
  position: string | null
  location: string | null
  startDate: string | null
  endDate: string | null
  current: boolean | null
  description: string | null
}

export interface SkillResponse {
  id: string
  skill: string
  level: string | null
}

export interface LanguageResponse {
  id: string
  language: string
  proficiency: string | null
}

export interface CertificationResponse {
  id: string
  name: string
  issuer: string | null
  issueYear: string | null
  url: string | null
}

export interface ProfileResponse {
  id: string
  fullName: string | null
  professionalTitle: string | null
  summary: string | null
  phone: string | null
  location: string | null
  yearsExperience: number | null
  preferredJobType: string | null
  preferredWorkMode: string | null
  preferredLocation: string | null
  linkedinUrl: string | null
  githubUrl: string | null
  portfolioUrl: string | null
  profileCompletion: number | null
  educations: EducationResponse[]
  experiences: ExperienceResponse[]
  skills: SkillResponse[]
  languages: LanguageResponse[]
  certifications: CertificationResponse[]
}

export interface CvDocumentResponse {
  id: string
  candidateId: string
  originalFileName: string | null
  contentType: string | null
  sizeBytes: number
  uploadedAt: string
}

/** Values offered for the free-string preference fields (backend stores
 *  them unvalidated; these mirror the job-service enum values). */
export const WORK_MODE_OPTIONS = ['ONSITE', 'HYBRID', 'REMOTE'] as const
export const JOB_TYPE_OPTIONS = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'] as const

export type ProfileItemKind = 'educations' | 'experiences' | 'skills' | 'languages' | 'certifications'

export const CV_MAX_SIZE_BYTES = 10 * 1024 * 1024
export const CV_ACCEPTED_EXTENSIONS = ['.pdf', '.docx']
