/**
 * Candidate applications server functions (client-safe imports only at
 * module level). All endpoints are authenticated and go through
 * gatewayFetch (cookie token + one refresh/retry on 401).
 * Failures are returned as plain objects so status/message/details survive
 * the server-fn RPC boundary (same convention as candidate.functions.ts).
 *
 * Apply is synchronous: the backend runs the AI match inline, so a request
 * may be slow, or return aiMatchStatus UNAVAILABLE with a null score. The
 * application is created either way — never treat that as a failed apply.
 */
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { applySchema, updateApplicationStatusSchema, withdrawSchema } from '@/features/applications/schemas'
import type { ApplicationResponse, StatusHistoryResponse } from '@/features/applications/types'
import type { Page } from '@/features/jobs/types'
import { ApiError } from './errors'

export type ApplicationResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string; details: string[] }

function failure<T>(error: unknown): ApplicationResult<T> {
  if (error instanceof ApiError) {
    return { ok: false, status: error.status, message: error.message, details: error.details }
  }
  return { ok: false, status: 500, message: 'Something went wrong. Please try again.', details: [] }
}

/** POST /applications {jobId, coverLetter?, cvDocumentId?} -> 201.
 *  409 already applied, 400 job not open / deadline passed, 503 job service. */
export const applyFn = createServerFn({ method: 'POST' })
  .validator(applySchema)
  .handler(async ({ data }): Promise<ApplicationResult<ApplicationResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      const body: Record<string, unknown> = { jobId: data.jobId }
      if (data.coverLetter) body.coverLetter = data.coverLetter
      if (data.cvDocumentId) body.cvDocumentId = data.cvDocumentId
      const application = await gatewayJson<ApplicationResponse>('/applications', jsonInit(body, 'POST'))
      return { ok: true, data: application }
    } catch (error) {
      return failure(error)
    }
  })

/** GET /applications/me — Spring Page, DESC appliedAt (backend-sorted). */
export const listMyApplicationsFn = createServerFn({ method: 'GET' })
  .validator(z.object({ page: z.number().int().min(0).default(0), size: z.number().int().min(1).max(100).default(20) }))
  .handler(async ({ data }): Promise<ApplicationResult<Page<ApplicationResponse>>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      const params = new URLSearchParams({ page: String(data.page), size: String(data.size) })
      const page = await gatewayJson<Page<ApplicationResponse>>(`/applications/me?${params.toString()}`, { method: 'GET' })
      return { ok: true, data: { ...page, content: Array.isArray(page.content) ? page.content : [] } }
    } catch (error) {
      return failure(error)
    }
  })

export const getApplicationFn = createServerFn({ method: 'GET' })
  .validator(z.object({ applicationId: z.uuid('Invalid application id') }))
  .handler(async ({ data }): Promise<ApplicationResult<ApplicationResponse>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      return { ok: true, data: await gatewayJson<ApplicationResponse>(`/applications/${data.applicationId}`, { method: 'GET' }) }
    } catch (error) {
      return failure(error)
    }
  })

export const getApplicationHistoryFn = createServerFn({ method: 'GET' })
  .validator(z.object({ applicationId: z.uuid('Invalid application id') }))
  .handler(async ({ data }): Promise<ApplicationResult<StatusHistoryResponse[]>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      const history = await gatewayJson<StatusHistoryResponse[]>(`/applications/${data.applicationId}/history`, { method: 'GET' })
      return { ok: true, data: Array.isArray(history) ? history : [] }
    } catch (error) {
      return failure(error)
    }
  })

/** GET /applications/recruiter — Spring Page of applications to the signed-in
 *  recruiter's jobs (all statuses), DESC appliedAt. Recruiter/admin only. */
export const listRecruiterApplicationsFn = createServerFn({ method: 'GET' })
  .validator(z.object({ page: z.number().int().min(0).default(0), size: z.number().int().min(1).max(100).default(20) }))
  .handler(async ({ data }): Promise<ApplicationResult<Page<ApplicationResponse>>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      const params = new URLSearchParams({ page: String(data.page), size: String(data.size) })
      const page = await gatewayJson<Page<ApplicationResponse>>(`/applications/recruiter?${params.toString()}`, { method: 'GET' })
      return { ok: true, data: { ...page, content: Array.isArray(page.content) ? page.content : [] } }
    } catch (error) {
      return failure(error)
    }
  })

/** GET /applications/job/{jobId} — bare array (no pagination) for one job.
 *  The backend filters to applications the caller may access. */
export const listJobApplicationsFn = createServerFn({ method: 'GET' })
  .validator(z.object({ jobId: z.uuid('Invalid job id') }))
  .handler(async ({ data }): Promise<ApplicationResult<ApplicationResponse[]>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      const applications = await gatewayJson<ApplicationResponse[]>(`/applications/job/${data.jobId}`, { method: 'GET' })
      return { ok: true, data: Array.isArray(applications) ? applications : [] }
    } catch (error) {
      return failure(error)
    }
  })

/** PATCH /applications/{id}/status {status, note?} (recruiter/admin).
 *  The backend enforces the state machine: 422 on illegal transitions. */
export const updateApplicationStatusFn = createServerFn({ method: 'POST' })
  .validator(updateApplicationStatusSchema)
  .handler(async ({ data }): Promise<ApplicationResult<ApplicationResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      const body: Record<string, unknown> = { status: data.status }
      if (data.note) body.note = data.note
      const application = await gatewayJson<ApplicationResponse>(
        `/applications/${data.applicationId}/status`,
        jsonInit(body, 'PATCH'),
      )
      return { ok: true, data: application }
    } catch (error) {
      return failure(error)
    }
  })

/** PATCH /applications/{id}/status {status:'WITHDRAWN'} — the only legal
 *  candidate transition; anything else is rejected server-side (403/422). */
export const withdrawApplicationFn = createServerFn({ method: 'POST' })
  .validator(withdrawSchema)
  .handler(async ({ data }): Promise<ApplicationResult<ApplicationResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      const body: Record<string, unknown> = { status: data.status }
      if (data.note) body.note = data.note
      const application = await gatewayJson<ApplicationResponse>(
        `/applications/${data.applicationId}/status`,
        jsonInit(body, 'PATCH'),
      )
      return { ok: true, data: application }
    } catch (error) {
      return failure(error)
    }
  })
