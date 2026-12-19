/** Mirror of backend ai-service DTOs (AiDtos.CvAnalysisResponse).
 *  All fields nullable/list fields may be null in stored analyses —
 *  render defensively, never fabricate missing values. */

export interface CvAnalysisExperience {
  company: string | null
  position: string | null
  period: string | null
  description: string | null
}

export interface CvAnalysisEducation {
  school: string | null
  degree: string | null
  field: string | null
  period: string | null
}

export interface CvAnalysisResponse {
  fullName: string | null
  professionalTitle: string | null
  summary: string | null
  skills: string[] | null
  experience: CvAnalysisExperience[] | null
  education: CvAnalysisEducation[] | null
  languages: string[] | null
  certifications: string[] | null
  suggestions: string[] | null
}
