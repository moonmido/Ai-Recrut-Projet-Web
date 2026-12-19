import * as React from 'react'
import { Download, FileText, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatFileSize, formatUploadedAt } from '@/features/candidate/format'
import {
  CV_ACCEPTED_EXTENSIONS,
  CV_MAX_SIZE_BYTES,
  type CvDocumentResponse,
} from '@/features/candidate/types'

type UploadResult =
  | { ok: true; document: CvDocumentResponse }
  | { ok: false; status: number; message: string; details?: string[] }

function validateFile(file: File): string | null {
  if (file.size === 0) return 'Please choose a file to upload.'
  if (file.size > CV_MAX_SIZE_BYTES) return 'File exceeds the 10 MB limit.'
  const lowerName = file.name.toLowerCase()
  if (!CV_ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
    return 'Only PDF and DOCX files are supported.'
  }
  return null
}

export function CvSection({
  cvs,
  onChanged,
}: {
  cvs: CvDocumentResponse[]
  onChanged: () => void | Promise<void>
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [file, setFile] = React.useState<File | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [uploading, setUploading] = React.useState(false)

  const pickFile = (next: File | null) => {
    setError(null)
    if (next) {
      const validationError = validateFile(next)
      if (validationError) {
        setError(validationError)
        setFile(null)
        if (inputRef.current) inputRef.current.value = ''
        return
      }
    }
    setFile(next)
  }

  const upload = async () => {
    if (!file) {
      setError('Please choose a file to upload.')
      return
    }
    setError(null)
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const res = await fetch('/api/cv-upload', { method: 'POST', body: form })
      const body = (await res.json().catch(() => ({}))) as Partial<UploadResult & { message?: string; details?: string[] }>
      if (!res.ok) {
        const details = Array.isArray(body.details) ? body.details : []
        const message =
          details.length > 0
            ? details.join('. ')
            : (body.message ?? 'Upload failed. Please try again.')
        // 422 (unreadable/no text extracted) and 503 (storage) deserve a
        // clearer hint than a generic failure.
        const hint =
          res.status === 422
            ? ' The file may be scanned/image-only or empty — try a text-based PDF/DOCX.'
            : res.status === 503
              ? ' The CV service is temporarily unavailable; your other data is unaffected.'
              : ''
        setError(`${message}${hint}`)
        toast.error(message)
        return
      }
      toast.success('CV uploaded')
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      await onChanged()
    } catch {
      const message = 'Could not reach the upload service. Please try again.'
      setError(message)
      toast.error(message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Upload a CV</CardTitle>
          <CardDescription>
            PDF or DOCX, up to 10 MB, with extractable text. Uploaded CVs cannot be deleted here — the newest one is
            used for analysis and applications by default.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error ? (
            <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-col gap-2">
            <Label htmlFor="cv-file">CV file</Label>
            <Input
              ref={inputRef}
              id="cv-file"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
              disabled={uploading}
            />
            {file ? (
              <p className="text-sm text-muted-foreground">
                {file.name} · {formatFileSize(file.size)}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">PDF/DOCX only, maximum 10 MB.</p>
            )}
          </div>
          <div>
            <Button onClick={() => void upload()} disabled={uploading || !file}>
              <Upload aria-hidden /> {uploading ? 'Uploading…' : 'Upload CV'}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Your CVs</CardTitle>
          <CardDescription>Newest first. Downloads go through your signed-in session.</CardDescription>
        </CardHeader>
        <CardContent>
          {cvs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No CVs uploaded yet.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {cvs.map((cv) => (
                <li key={cv.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{cv.originalFileName ?? 'CV'}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(cv.sizeBytes)}
                        {formatUploadedAt(cv.uploadedAt) ? ` · ${formatUploadedAt(cv.uploadedAt)}` : ''}
                      </p>
                    </div>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <a href={`/api/cv-download/${cv.id}?from=me`}>
                      <Download aria-hidden /> Download
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
