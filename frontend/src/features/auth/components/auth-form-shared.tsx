export function fieldError(errors: unknown[]): string | undefined {
  const first = errors[0]
  if (!first) return undefined
  if (typeof first === 'string') return first
  if (typeof first === 'object' && 'message' in first && typeof first.message === 'string') return first.message
  return String(first)
}

function formatAuthFailure(status: number, message: string, details: string[]): string {
  const base = details.length > 0 ? details.join('. ') : message
  if (status === 401) return 'Invalid email or password.'
  if (status === 409) return 'An account with this email already exists.'
  if (status === 503) return 'The service is temporarily unavailable. Please try again.'
  return base
}

export { formatAuthFailure }
