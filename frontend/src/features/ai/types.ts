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

/** Mirror of backend AiDtos.MatchResponse (POST /ai/match, recruiter/admin).
 *  Running a match also persists it, so it later appears in recommendations. */
export interface MatchResponse {
  score: number
  matchedSkills: string[] | null
  missingSkills: string[] | null
  strengths: string[] | null
  gaps: string[] | null
  explanation: string | null
}

/** Mirror of backend AiDtos.Recommendation (persisted matches, score DESC).
 *  `candidateName` is often "" (backend only fills it from stored JSON) —
 *  fall back to a candidate lookup / the candidate id. */
export interface Recommendation {
  candidateId: string
  candidateName: string | null
  score: number
  matchedSkills: string[] | null
  missingSkills: string[] | null
  explanation: string | null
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
