import { formatDate } from '@/features/jobs/format'

export { formatDate }

/** 1536 -> "1.5 KB". */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = units[0]
  for (let i = 1; i < units.length && value >= 1024; i++) {
    value /= 1024
    unit = units[i]
  }
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${unit}`
}

/** "2020" / "Jun 2020" style ranges from the backend's free-string dates. */
export function formatDateRange(start: string | null, end: string | null, current = false): string | null {
  const from = (start ?? '').trim()
  const to = current ? 'Present' : (end ?? '').trim()
  if (from && to) return `${from} – ${to}`
  return from || to || null
}

export function formatUploadedAt(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
