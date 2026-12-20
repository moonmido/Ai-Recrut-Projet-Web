/** Shared API error shape. Parses both the service envelope
 *  {timestamp,status,error,message,path,details?} and the gateway 401
 *  envelope (same fields minus timestamp/details). Never string-match
 *  messages — branch on `status` and render `message`/`details`. */
export class ApiError extends Error {
  readonly status: number
  readonly details: string[]
  readonly path?: string

  constructor(status: number, message: string, details: string[] = [], path?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    this.path = path
  }
}

type ErrorEnvelope = {
  status?: number
  message?: string
  details?: string[]
  path?: string
}

export async function parseErrorResponse(res: Response): Promise<ApiError> {
  let body: ErrorEnvelope = {}
  try {
    body = (await res.json()) as ErrorEnvelope
  } catch {
    // Non-JSON body (e.g. gateway down / HTML error page).
  }
  const message =
    body.message ?? (res.status === 503 ? 'Service unavailable. Please try again later.' : `Request failed (${res.status})`)
  return new ApiError(res.status, message, Array.isArray(body.details) ? body.details : [], body.path)
}

export function toUserMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.details.length > 0) return error.details.join('. ')
    return error.message
  }
  if (error instanceof Error) return error.message
  return 'Something went wrong. Please try again.'
}
