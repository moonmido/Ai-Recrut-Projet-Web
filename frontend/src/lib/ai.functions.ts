/**
 * AI CV analysis server functions (client-safe imports only at module
 * level). Candidate-only, via gatewayFetch (cookie token + refresh/retry).
 * Failures are returned as plain objects (same convention as the other
 * server-fn modules) so the UI can branch on status:
 *  - 404 on latest = no completed analysis yet (empty state, not an error)
 *  - 502/503 = Groq/CV service unavailable — degrade, never fabricate
 *  - 422 = no meaningful CV text extracted
 */
import { createServerFn } from '@tanstack/react-start'
import { analyzeCvSchema, generateDescriptionSchema, improveDescriptionSchema, matchSchema } from '@/features/ai/schemas'
import type { CvAnalysisResponse, GenerateDescriptionResponse, MatchResponse, Recommendation } from '@/features/ai/types'
import { ApiError } from './errors'

export type AiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string; details: string[] }

function failure<T>(error: unknown): AiResult<T> {
  if (error instanceof ApiError) {
    return { ok: false, status: error.status, message: error.message, details: error.details }
  }
  return { ok: false, status: 500, message: 'Something went wrong. Please try again.', details: [] }
}

/** POST /ai/cv/analyze {cvDocumentId?} — omit/null analyzes the latest CV. */
export const analyzeCvFn = createServerFn({ method: 'POST' })
  .validator(analyzeCvSchema)
  .handler(async ({ data }): Promise<AiResult<CvAnalysisResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      const body = data.cvDocumentId ? { cvDocumentId: data.cvDocumentId } : { cvDocumentId: null }
      return { ok: true, data: await gatewayJson<CvAnalysisResponse>('/ai/cv/analyze', jsonInit(body, 'POST')) }
    } catch (error) {
      return failure(error)
    }
  })

/** POST /ai/jobs/generate-description {title, companyName?, location?,
 *  workMode?, requiredSkills?, minExperienceYears?, educationLevel?}
 *  (recruiter/admin). 502/503 = Groq unavailable — degrade, never fabricate. */
export const generateDescriptionFn = createServerFn({ method: 'POST' })
  .validator(generateDescriptionSchema)
  .handler(async ({ data }): Promise<AiResult<GenerateDescriptionResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      const body: Record<string, unknown> = { title: data.title }
      if (data.companyName) body.companyName = data.companyName
      if (data.location) body.location = data.location
      if (data.workMode) body.workMode = data.workMode
      if (data.requiredSkills?.length) body.requiredSkills = data.requiredSkills
      if (data.minExperienceYears != null) body.minExperienceYears = data.minExperienceYears
      if (data.educationLevel) body.educationLevel = data.educationLevel
      return { ok: true, data: await gatewayJson<GenerateDescriptionResponse>('/ai/jobs/generate-description', jsonInit(body, 'POST')) }
    } catch (error) {
      return failure(error)
    }
  })

/** POST /ai/jobs/improve-description {description} (recruiter/admin).
 *  The backend returns the improved text in `description`. */
export const improveDescriptionFn = createServerFn({ method: 'POST' })
  .validator(improveDescriptionSchema)
  .handler(async ({ data }): Promise<AiResult<GenerateDescriptionResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      return {
        ok: true,
        data: await gatewayJson<GenerateDescriptionResponse>('/ai/jobs/improve-description', jsonInit({ description: data.description }, 'POST')),
      }
    } catch (error) {
      return failure(error)
    }
  })

/** POST /ai/match {jobId, candidateId} (recruiter/admin, own jobs only).
 *  Synchronous Groq call: slow, and 502/503 when the provider is unavailable
 *  — degrade, never fabricate a score. A successful match is persisted
 *  server-side and then appears in the job's recommendations. */
export const matchCandidateFn = createServerFn({ method: 'POST' })
  .validator(matchSchema)
  .handler(async ({ data }): Promise<AiResult<MatchResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      return {
        ok: true,
        data: await gatewayJson<MatchResponse>('/ai/match', jsonInit({ jobId: data.jobId, candidateId: data.candidateId }, 'POST')),
      }
    } catch (error) {
      return failure(error)
    }
  })

/** GET /ai/jobs/{jobId}/recommendations — bare array, score DESC. Only
 *  previously computed (persisted) matches; this never computes new ones. */
export const listJobRecommendationsFn = createServerFn({ method: 'GET' })
  .validator(matchSchema.pick({ jobId: true }))
  .handler(async ({ data }): Promise<AiResult<Recommendation[]>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      const recommendations = await gatewayJson<Recommendation[]>(`/ai/jobs/${data.jobId}/recommendations`, { method: 'GET' })
      return { ok: true, data: Array.isArray(recommendations) ? recommendations : [] }
    } catch (error) {
      return failure(error)
    }
  })

/** GET /ai/candidates/me/analysis/latest — 404 when none completed yet. */
export const getLatestAnalysisFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AiResult<CvAnalysisResponse>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      return { ok: true, data: await gatewayJson<CvAnalysisResponse>('/ai/candidates/me/analysis/latest', { method: 'GET' }) }
    } catch (error) {
      return failure(error)
    }
  },
)
