/**
 * BFF auth server functions (client-safe imports only at module level).
 * Handlers run server-side: they call the gateway via api.server.ts and
 * write httpOnly session cookies — tokens never reach browser JS.
 * Failures are returned as plain objects (not thrown) so status/message/
 * details survive the server-fn RPC boundary intact.
 */
import { createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'
import { loginSchema, registerSchema } from '@/features/auth/schemas'
import { ACCESS_COOKIE, REFRESH_COOKIE, type UserResponse } from '@/features/auth/types'
import { ApiError } from './errors'

export type AuthActionResult =
  | { ok: true; user: UserResponse }
  | { ok: false; status: number; message: string; details: string[] }

function failure(error: unknown): AuthActionResult {
  if (error instanceof ApiError) {
    return { ok: false, status: error.status, message: error.message, details: error.details }
  }
  return { ok: false, status: 500, message: 'Something went wrong. Please try again.', details: [] }
}

export const loginFn = createServerFn({ method: 'POST' })
  .validator(loginSchema)
  .handler(async ({ data }): Promise<AuthActionResult> => {
    const { rawGatewayFetch, setSessionCookies } = await import('./api.server')
    const { parseErrorResponse } = await import('./errors')
    try {
      const res = await rawGatewayFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw await parseErrorResponse(res)
      const auth = await res.json()
      setSessionCookies(auth)
      return { ok: true, user: auth.user }
    } catch (error) {
      return failure(error)
    }
  })

export const registerFn = createServerFn({ method: 'POST' })
  .validator(registerSchema)
  .handler(async ({ data }): Promise<AuthActionResult> => {
    const { rawGatewayFetch, setSessionCookies } = await import('./api.server')
    const { parseErrorResponse } = await import('./errors')
    try {
      const res = await rawGatewayFetch('/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (!res.ok) throw await parseErrorResponse(res)
      const auth = await res.json()
      setSessionCookies(auth)
      return { ok: true, user: auth.user }
    } catch (error) {
      return failure(error)
    }
  })

/** Rotate the refresh token (single-flight inside api.server) and re-set cookies. */
export const refreshFn = createServerFn({ method: 'POST' }).handler(
  async (): Promise<AuthActionResult> => {
    const { refreshAndSetSessionCookies } = await import('./api.server')
    const auth = await refreshAndSetSessionCookies()
    if (!auth) {
      return { ok: false, status: 401, message: 'Session expired. Please log in again.', details: [] }
    }
    return { ok: true, user: auth.user }
  },
)

/** Best-effort gateway logout (revokes refresh token), cookies cleared regardless. */
export const logoutFn = createServerFn({ method: 'POST' }).handler(async (): Promise<{ ok: true }> => {
  const { gatewayFetch, clearSessionCookies } = await import('./api.server')
  try {
    const refreshToken = getCookie(REFRESH_COOKIE)
    if (refreshToken) {
      await gatewayFetch('/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
    }
  } catch {
    // Ignore: local logout (cookie clearing) must always succeed.
  }
  clearSessionCookies()
  return { ok: true }
})

/** Current session user, or null when anonymous / session unrecoverable.
 *  gatewayFetch already attempts exactly one refresh + retry on 401. */
export const getMeFn = createServerFn({ method: 'GET' }).handler(
  async (): Promise<UserResponse | null> => {
    if (!getCookie(ACCESS_COOKIE) && !getCookie(REFRESH_COOKIE)) return null
    const { gatewayJson } = await import('./api.server')
    try {
      return await gatewayJson<UserResponse>('/auth/me', { method: 'GET' })
    } catch {
      return null
    }
  },
)
