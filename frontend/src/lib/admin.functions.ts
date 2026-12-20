/**
 * Admin server functions (client-safe imports only at module level).
 * All endpoints are authenticated and go through gatewayFetch (cookie
 * token + one refresh/retry on 401). Each handler also re-checks the
 * caller's role server-side (/auth/me must be ADMIN): server functions
 * are directly callable endpoints, so the route guard alone is not
 * enough — the backend enforces the same rule (403) as the last line.
 * Failures are returned as plain objects so status/message/details
 * survive the server-fn RPC boundary (same convention as jobs.functions.ts).
 */
import { createServerFn } from '@tanstack/react-start'
import {
  adminJobListSchema,
  moderateJobSchema,
  setUserEnabledSchema,
} from '@/features/admin/schemas'
import type { UserResponse } from '@/features/auth/types'
import type { JobResponse, Page } from '@/features/jobs/types'
import { ApiError } from './errors'

export type AdminResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string; details: string[] }

function failure<T>(error: unknown): AdminResult<T> {
  if (error instanceof ApiError) {
    return { ok: false, status: error.status, message: error.message, details: error.details }
  }
  return { ok: false, status: 500, message: 'Something went wrong. Please try again.', details: [] }
}

/** ADMIN-only gate for every handler below (401 propagates, non-admin -> 403). */
async function requireAdmin(): Promise<void> {
  const { gatewayJson } = await import('./api.server')
  const me = await gatewayJson<UserResponse>('/auth/me', { method: 'GET' })
  if (me.role !== 'ADMIN') throw new ApiError(403, 'Admin access required')
}

/** GET /admin/users — bare array, unpaginated (backend has no paging here). */
export const listUsersFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<AdminResult<UserResponse[]>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      await requireAdmin()
      const users = await gatewayJson<UserResponse[]>('/admin/users', { method: 'GET' })
      return { ok: true, data: Array.isArray(users) ? users : [] }
    } catch (error) {
      return failure(error)
    }
  },
)

/** PATCH /admin/users/{id}/enabled?enabled=… — enabled=false blocks login (401);
 *  the backend does not stop an admin disabling their own account, so the UI
 *  disables that action for the signed-in admin. */
export const setUserEnabledFn = createServerFn({ method: 'POST' })
  .validator(setUserEnabledSchema)
  .handler(async ({ data }): Promise<AdminResult<UserResponse>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      await requireAdmin()
      const params = new URLSearchParams({ enabled: String(data.enabled) })
      const user = await gatewayJson<UserResponse>(
        `/admin/users/${data.userId}/enabled?${params.toString()}`,
        { method: 'PATCH' },
      )
      return { ok: true, data: user }
    } catch (error) {
      return failure(error)
    }
  })

/** GET /jobs?status=… — Spring Page for the moderation queue. Status is
 *  filtered by the backend query (findByStatus) before paging, so the
 *  page totals are trustworthy here (unlike the public board's extra filters). */
export const listAdminJobsFn = createServerFn({ method: 'GET' })
  .validator(adminJobListSchema)
  .handler(async ({ data }): Promise<AdminResult<Page<JobResponse>>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      await requireAdmin()
      const params = new URLSearchParams({ page: String(data.page), size: String(data.size) })
      if (data.status !== 'ALL') params.set('status', data.status)
      const page = await gatewayJson<Page<JobResponse>>(`/jobs?${params.toString()}`, { method: 'GET' })
      return { ok: true, data: { ...page, content: Array.isArray(page.content) ? page.content : [] } }
    } catch (error) {
      return failure(error)
    }
  })

/** PATCH /jobs/{id}/moderate {action} — approve -> PUBLISHED, reject -> MODERATED.
 *  No backend state guard; the UI gates actions by current status. */
export const moderateJobFn = createServerFn({ method: 'POST' })
  .validator(moderateJobSchema)
  .handler(async ({ data }): Promise<AdminResult<JobResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      await requireAdmin()
      const job = await gatewayJson<JobResponse>(
        `/jobs/${data.jobId}/moderate`,
        jsonInit({ action: data.action }, 'PATCH'),
      )
      return { ok: true, data: job }
    } catch (error) {
      return failure(error)
    }
  })
