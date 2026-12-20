/** Mirror of backend auth-service DTOs (AuthDtos). */
export type Role = 'CANDIDATE' | 'RECRUITER' | 'ADMIN'

export interface UserResponse {
  id: string
  email: string
  role: Role
  enabled: boolean
  createdAt: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresInMs: number
  user: UserResponse
}

export const ACCESS_COOKIE = 'access_token'
export const REFRESH_COOKIE = 'refresh_token'
/** Fallback refresh-cookie lifetime when the backend does not return one (≈7 days). */
export const REFRESH_COOKIE_MAX_AGE_S = 7 * 24 * 60 * 60
