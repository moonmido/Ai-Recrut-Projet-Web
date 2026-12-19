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

/** Mirror of backend GenerateDescriptionResponse. For improve requests the
 *  backend puts the improved text in `description` and leaves the lists
 *  empty — read `improvedDescription || description` for improved text. */
export interface GenerateDescriptionResponse {
  description: string | null
  responsibilities: string[] | null
  requirements: string[] | null
  suggestedExperience: string | null
  improvedDescription: string | null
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
