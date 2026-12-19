import { createFileRoute } from '@tanstack/react-router'
import { CV_ACCEPTED_EXTENSIONS, CV_MAX_SIZE_BYTES } from '@/features/candidate/types'
import { ApiError } from '@/lib/errors'

/**
 * BFF server route for CV upload (multipart cannot ride a server fn
 * reliably). The browser posts FormData here; we validate (PDF/DOCX,
 * <=10 MB, mirroring candidate-service CvService) and forward the file
 * to the gateway with the session cookie token (gatewayFetch handles
 * exactly one refresh+retry). Error statuses mirror the backend:
 * 400 empty/too large, 422 unsupported type / unreadable content.
 */
export const Route = createFileRoute('/api/cv-upload')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { gatewayFetch } = await import('@/lib/api.server')
        const { parseErrorResponse } = await import('@/lib/errors')

        let file: File | null = null
        try {
          const form = await request.formData()
          const value = form.get('file')
          if (value instanceof File) file = value
        } catch {
          return Response.json({ message: 'Could not read the uploaded file.' }, { status: 400 })
        }
        if (!file || file.size === 0) {
          return Response.json({ message: 'Please choose a file to upload.' }, { status: 400 })
        }
        if (file.size > CV_MAX_SIZE_BYTES) {
          return Response.json({ message: 'File exceeds the 10 MB limit.' }, { status: 400 })
        }
        const lowerName = file.name.toLowerCase()
        if (!CV_ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
          return Response.json(
            { message: 'Only PDF and DOCX files are supported.' },
            { status: 422 },
          )
        }

        const upstream = new FormData()
        upstream.append('file', file, file.name)

        let res: Response
        try {
          res = await gatewayFetch('/candidates/me/cv', { method: 'POST', body: upstream })
        } catch (error) {
          // Gateway unreachable -> ApiError(503) from rawGatewayFetch.
          const status = error instanceof ApiError ? error.status : 503
          const message = error instanceof Error ? error.message : 'Service unavailable.'
          return Response.json({ message, details: [] }, { status })
        }
        if (!res.ok) {
          const error = await parseErrorResponse(res)
          return Response.json(
            { message: error.message, details: error.details },
            { status: error.status },
          )
        }
        return Response.json(await res.json(), { status: 201 })
      },
    },
  },
})
