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
import { jobSearchSchema, type JobSearch } from '@/features/jobs/schemas'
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
