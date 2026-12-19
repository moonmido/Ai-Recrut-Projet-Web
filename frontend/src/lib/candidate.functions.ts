/**
 * Candidate profile & CV server functions (client-safe imports only at
 * module level). All endpoints are authenticated and candidate-only, so
 * they go through gatewayFetch (cookie token + one refresh/retry on 401).
 * Failures are returned as plain objects so status/message/details survive
 * the server-fn RPC boundary (same convention as auth/jobs functions).
 *
 * Profile PUT semantics: omitting/null fields are ignored by the backend,
 * and "" clears a string field — the form therefore always sends every
 * string field (see features/candidate/schemas.ts).
 */
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import {
  certificationSchema,
  educationSchema,
  experienceSchema,
  languageSchema,
  profileUpdateSchema,
  skillSchema,
} from '@/features/candidate/schemas'
import type { CvDocumentResponse, ProfileItemKind, ProfileResponse } from '@/features/candidate/types'
import { ApiError } from './errors'

export type CandidateResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string; details: string[] }

function failure<T>(error: unknown): CandidateResult<T> {
  if (error instanceof ApiError) {
    return { ok: false, status: error.status, message: error.message, details: error.details }
  }
  return { ok: false, status: 500, message: 'Something went wrong. Please try again.', details: [] }
}

const itemKindSchema = z.enum(['educations', 'experiences', 'skills', 'languages', 'certifications'])

export const addProfileItemSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('educations'), data: educationSchema }),
  z.object({ kind: z.literal('experiences'), data: experienceSchema }),
  z.object({ kind: z.literal('skills'), data: skillSchema }),
  z.object({ kind: z.literal('languages'), data: languageSchema }),
  z.object({ kind: z.literal('certifications'), data: certificationSchema }),
])

export type AddProfileItemInput = z.infer<typeof addProfileItemSchema>

async function fetchMyProfile(): Promise<ProfileResponse> {
  const { gatewayJson } = await import('./api.server')
  return gatewayJson<ProfileResponse>('/candidates/me', { method: 'GET' })
}

export const getMyProfileFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<CandidateResult<ProfileResponse>> => {
    try {
      return { ok: true, data: await fetchMyProfile() }
    } catch (error) {
      return failure(error)
    }
  },
)

export const updateMyProfileFn = createServerFn({ method: 'POST' })
  .validator(profileUpdateSchema)
  .handler(async ({ data }): Promise<CandidateResult<ProfileResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      const profile = await gatewayJson<ProfileResponse>('/candidates/me', jsonInit(data, 'PUT'))
      return { ok: true, data: profile }
    } catch (error) {
      return failure(error)
    }
  })

/** Add a profile sub-item (POST /candidates/me/{kind}), then return the
 *  refreshed profile so the UI never renders a stale list. */
export const addProfileItemFn = createServerFn({ method: 'POST' })
  .validator(addProfileItemSchema)
  .handler(async ({ data }): Promise<CandidateResult<ProfileResponse>> => {
    const { gatewayJson, jsonInit } = await import('./api.server')
    try {
      await gatewayJson<unknown>(`/candidates/me/${data.kind}`, jsonInit(data.data, 'POST'))
      return { ok: true, data: await fetchMyProfile() }
    } catch (error) {
      return failure(error)
    }
  })

/** Delete a profile sub-item (DELETE /candidates/me/{kind}/{itemId}, 204).
 *  There are no edit endpoints — the UI offers delete + re-add. */
export const deleteProfileItemFn = createServerFn({ method: 'POST' })
  .validator(z.object({ kind: itemKindSchema, itemId: z.uuid('Invalid item id') }))
  .handler(async ({ data }): Promise<CandidateResult<ProfileResponse>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      await gatewayJson<unknown>(`/candidates/me/${data.kind}/${data.itemId}`, { method: 'DELETE' })
      return { ok: true, data: await fetchMyProfile() }
    } catch (error) {
      return failure(error)
    }
  })

export const listMyCvsFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<CandidateResult<CvDocumentResponse[]>> => {
    const { gatewayJson } = await import('./api.server')
    try {
      const cvs = await gatewayJson<CvDocumentResponse[]>('/candidates/me/cv', { method: 'GET' })
      return { ok: true, data: Array.isArray(cvs) ? cvs : [] }
    } catch (error) {
      return failure(error)
    }
  },
)

export type { ProfileItemKind }
