/**
 * Public job board server functions (client-safe imports only at module level).
 * These call the gateway WITHOUT auth (rawGatewayFetch): GET /jobs and
 * GET /jobs/{id} are public routes, so anonymous browsing works and an
 * expired/absent session cookie never breaks the board.
 * Failures are returned as plain objects so status/message survive the
 * server-fn RPC boundary (same convention as auth.functions.ts).
 */
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { jobRequestSchema, jobSearchSchema, type JobRequestInput, type JobSearch } from '@/features/jobs/schemas'
import { JOB_PAGE_SIZE, type JobResponse, type Page } from '@/features/jobs/types'
import { ApiError } from './errors'

export type JobListResult =
  | { ok: true; jobs: JobResponse[]; page: number; hasMore: boolean }
  | { ok: false; status: number; message: string }

export type JobDetailResult =
  | { ok: true; job: JobResponse }
  | { ok: false; status: number; message: string }

function failure(error: unknown): { status: number; message: string } {
  if (error instanceof ApiError) return { status: error.status, message: error.message }
  return { status: 500, message: 'Something went wrong. Please try again.' }
}

/** Salary overlap for the client-side min/max filter. A missing bound uses
 *  the other bound as the effective edge; a job with no salary at all is
 *  excluded whenever a salary filter is set. */
function matchesSalary(job: JobResponse, min?: number, max?: number): boolean {
  if (min == null && max == null) return true
  if (job.minSalary == null && job.maxSalary == null) return false
  const effectiveMin = job.minSalary ?? job.maxSalary!
  const effectiveMax = job.maxSalary ?? job.minSalary!
  if (min != null && effectiveMax < min) return false
  if (max != null && effectiveMin > max) return false
  return true
}

export const listPublishedJobsFn = createServerFn({ method: 'GET' })
  .validator(jobSearchSchema)
  .handler(async ({ data }): Promise<JobListResult> => {
    const { rawGatewayFetch } = await import('./api.server')
    const { parseErrorResponse } = await import('./errors')
    const size = data.size ?? JOB_PAGE_SIZE
    try {
      const params = new URLSearchParams()
      // Mandatory: without it DRAFT/MODERATED/CLOSED jobs leak into the board.
      params.set('status', 'PUBLISHED')
      params.set('page', String(data.page))
      params.set('size', String(size))
      if (data.q) params.set('q', data.q)
      if (data.location) params.set('location', data.location)
      if (data.workMode) params.set('workMode', data.workMode)
      if (data.employmentType) params.set('employmentType', data.employmentType)
      if (data.skill) params.set('skill', data.skill)
      // minSalary/maxSalary: not a backend param — filtered below.

      const res = await rawGatewayFetch(`/jobs?${params.toString()}`)
      if (!res.ok) throw await parseErrorResponse(res)
      const page = (await res.json()) as Page<JobResponse>
      const content = Array.isArray(page.content) ? page.content : []
      const jobs = content.filter((job) => matchesSalary(job, data.minSalary, data.maxSalary))
      // totalElements is the pre-filter count and hasMore must not rely on
      // it: a full *raw* page is the only safe "there may be more" signal.
      return { ok: true, jobs, page: data.page, hasMore: content.length === size }
    } catch (error) {
      return { ok: false, ...failure(error) }
    }
  })

export const getJobFn = createServerFn({ method: 'GET' })
  .validator(z.object({ jobId: z.uuid('Invalid job id') }))
  .handler(async ({ data }): Promise<JobDetailResult> => {
    const { rawGatewayFetch } = await import('./api.server')
    const { parseErrorResponse } = await import('./errors')
    try {
      const res = await rawGatewayFetch(`/jobs/${data.jobId}`)
      if (!res.ok) throw await parseErrorResponse(res)
      return { ok: true, job: (await res.json()) as JobResponse }
    } catch (error) {
      return { ok: false, ...failure(error) }
    }
  })

export type { JobSearch }

/* ------------------------------------------------------------------ *
 * Recruiter job management (authenticated). These MUST go through
 * gatewayFetch (cookie token) — `/jobs/mine` is reachable anonymously
 * at the gateway, but without the token the backend cannot identify
 * the recruiter. Failures return plain objects like the rest.
 * ------------------------------------------------------------------ */

export type JobManageResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string; details: string[] }

function manageFailure<T>(error: unknown): JobManageResult<T> {
  if (error instanceof ApiError) {
    return { ok: false, status: error.status, message: error.message, details: error.details }
  }
  return { ok: false, status: 500, message: 'Something went wrong. Please try again.', details: [] }
}

function cleanTags(tags: string[] | undefined): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const tag of tags ?? []) {
    const trimmed = tag.trim()
    const key = trimmed.toLowerCase()
    if (trimmed && !seen.has(key)) {
      seen.add(key)
      result.push(trimmed)
    }
  }
  return result
}

/** JobRequest body for the gateway: empty optional text -> null, deadline
 *  string -> ISO instant (or null), tags trimmed/deduped. */
function toJobBody(request: JobRequestInput): Record<string, unknown> {
  const blankToNull = (value: string | null | undefined) => {
    const trimmed = value?.trim()
    return trimmed ? trimmed : null
  }
  let deadline: string | null = null
  if (request.applicationDeadline) {
    const parsed = new Date(request.applicationDeadline)
    deadline = Number.isNaN(parsed.getTime()) ? null : parsed.toISOString()
  }
  return {
    companyName: request.companyName.trim(),
    title: request.title.trim(),
    description: request.description.trim(),
    location: blankToNull(request.location),
    workMode: request.workMode ?? null,
    employmentType: request.employmentType ?? null,
    minSalary: request.minSalary ?? null,
    maxSalary: request.maxSalary ?? null,
    currency: blankToNull(request.currency),
    minExperienceYears: request.minExperienceYears ?? null,
    educationLevel: blankToNull(request.educationLevel),
    applicationDeadline: deadline,
    requiredSkills: cleanTags(request.requiredSkills),
    categories: cleanTags(request.categories),
  }
}

/** GET /jobs/mine — Spring Page of the signed-in recruiter's jobs (all statuses). */
export const listMyJobsFn = createServerFn({ method: 'GET' })
  .validator(z.object({ page: z.number().int().min(0).default(0), size: z.number().int().min(1).max(100).default(20) }))
  .handler(async ({ data }): Promise<JobManageResult<Page<JobResponse>>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      const params = new URLSearchParams({ page: String(data.page), size: String(data.size) })
      const page = await gatewayJson<Page<JobResponse>>(`/jobs/mine?${params.toString()}`, { method: 'GET' })
      return { ok: true, data: { ...page, content: Array.isArray(page.content) ? page.content : [] } }
    } catch (error) {
      return manageFailure(error)
    }
  })

/** POST /jobs -> 201, created as DRAFT. */
export const createJobFn = createServerFn({ method: 'POST' })
  .validator(jobRequestSchema)
  .handler(async ({ data }): Promise<JobManageResult<JobResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      return { ok: true, data: await gatewayJson<JobResponse>('/jobs', jsonInit(toJobBody(data), 'POST')) }
    } catch (error) {
      return manageFailure(error)
    }
  })

/** PUT /jobs/{id} — full replace (backend has no partial update). */
export const updateJobFn = createServerFn({ method: 'POST' })
  .validator(z.object({ jobId: z.uuid('Invalid job id'), request: jobRequestSchema }))
  .handler(async ({ data }): Promise<JobManageResult<JobResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      return {
        ok: true,
        data: await gatewayJson<JobResponse>(`/jobs/${data.jobId}`, jsonInit(toJobBody(data.request), 'PUT')),
      }
    } catch (error) {
      return manageFailure(error)
    }
  })

/** PATCH /jobs/{id}/publish — no backend state guard; UI gates by status. */
export const publishJobFn = createServerFn({ method: 'POST' })
  .validator(z.object({ jobId: z.uuid('Invalid job id') }))
  .handler(async ({ data }): Promise<JobManageResult<JobResponse>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      return { ok: true, data: await gatewayJson<JobResponse>(`/jobs/${data.jobId}/publish`, { method: 'PATCH' }) }
    } catch (error) {
      return manageFailure(error)
    }
  })

/** PATCH /jobs/{id}/close — no backend state guard; UI gates by status. */
export const closeJobFn = createServerFn({ method: 'POST' })
  .validator(z.object({ jobId: z.uuid('Invalid job id') }))
  .handler(async ({ data }): Promise<JobManageResult<JobResponse>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      return { ok: true, data: await gatewayJson<JobResponse>(`/jobs/${data.jobId}/close`, { method: 'PATCH' }) }
    } catch (error) {
      return manageFailure(error)
    }
  })

/** DELETE /jobs/{id} -> 204. */
export const deleteJobFn = createServerFn({ method: 'POST' })
  .validator(z.object({ jobId: z.uuid('Invalid job id') }))
  .handler(async ({ data }): Promise<JobManageResult<null>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      await gatewayJson<null>(`/jobs/${data.jobId}`, { method: 'DELETE' })
      return { ok: true, data: null }
    } catch (error) {
      return manageFailure(error)
    }
  })
