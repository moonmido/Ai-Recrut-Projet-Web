/**
 * SERVER-ONLY gateway client (BFF core). Never import from client code:
 * it reads the session cookies and the server-side API_BASE_URL.
 * The browser only ever talks to TanStack server functions / server routes,
 * which call the gateway from here with `Authorization: Bearer <cookie>`.
 */
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'
import { ApiError, parseErrorResponse } from './errors'
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REFRESH_COOKIE_MAX_AGE_S,
  type AuthResponse,
} from '@/features/auth/types'

const API_BASE_URL = (process.env.API_BASE_URL ?? 'http://localhost:8080/api/v1').replace(/\/$/, '')

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge,
  }
}

export function setSessionCookies(auth: AuthResponse): void {
  setCookie(ACCESS_COOKIE, auth.accessToken, cookieOptions(Math.max(1, Math.floor(auth.expiresInMs / 1000))))
  setCookie(REFRESH_COOKIE, auth.refreshToken, cookieOptions(REFRESH_COOKIE_MAX_AGE_S))
}

export function clearSessionCookies(): void {
  deleteCookie(ACCESS_COOKIE, { path: '/' })
  deleteCookie(REFRESH_COOKIE, { path: '/' })
}

/** Raw gateway fetch (no auth, no retry). Throws ApiError(503) when the gateway is unreachable. */
export async function rawGatewayFetch(path: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(`${API_BASE_URL}${path}`, init)
  } catch {
    throw new ApiError(503, 'Cannot reach the API gateway. Is the backend running?')
  }
}

// --- Refresh: single-flight around the network call -------------------------
// The backend rotates refresh tokens (old one revoked), so parallel server
// functions hitting an expired access token must share ONE refresh request.
// Each caller sets the cookies itself afterwards, inside its own request
// context. Known limitation: multi-instance deployments can still race
// across processes — affected users simply re-login.
let refreshInFlight: Promise<AuthResponse | null> | null = null

export function refreshSessionTokens(): Promise<AuthResponse | null> {
  if (!refreshInFlight) {
    const refreshToken = getCookie(REFRESH_COOKIE)
    if (!refreshToken) return Promise.resolve(null)
    refreshInFlight = (async (): Promise<AuthResponse | null> => {
      try {
        const res = await rawGatewayFetch('/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        })
        if (!res.ok) return null
        return (await res.json()) as AuthResponse
      } catch {
        return null
      }
    })()
  }
  return refreshInFlight.finally(() => {
    refreshInFlight = null
  })
}

/** Refresh (single-flight) and write the new cookies in the caller's request context. */
export async function refreshAndSetSessionCookies(): Promise<AuthResponse | null> {
  const auth = await refreshSessionTokens()
  if (auth) setSessionCookies(auth)
  else clearSessionCookies()
  return auth
}

/**
 * Authenticated gateway fetch: forwards the access cookie, and on 401 makes
 * exactly one refresh + retry. On refresh failure cookies are cleared and
 * the original 401 response is returned (guards turn that into /login).
 */
export async function gatewayFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const accessToken = getCookie(ACCESS_COOKIE)
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  const res = await rawGatewayFetch(path, { ...init, headers })
  if (res.status !== 401 || !accessToken) return res

  const refreshed = await refreshSessionTokens()
  if (!refreshed) {
    clearSessionCookies()
    return res
  }
  setSessionCookies(refreshed)
  const retryHeaders = new Headers(headers)
  retryHeaders.set('Authorization', `Bearer ${refreshed.accessToken}`)
  return rawGatewayFetch(path, { ...init, headers: retryHeaders })
}

/** JSON convenience wrapper: parses the body, throws ApiError on non-2xx. */
export async function gatewayJson<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  const res = auth ? await gatewayFetch(path, init) : await rawGatewayFetch(path, init)
  if (!res.ok) throw await parseErrorResponse(res)
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export function jsonInit(body: unknown, method = 'POST'): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}
