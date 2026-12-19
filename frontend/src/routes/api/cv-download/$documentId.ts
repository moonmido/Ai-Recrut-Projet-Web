import { createFileRoute } from '@tanstack/react-router'
import { ApiError } from '@/lib/errors'

/**
 * BFF server route for CV downloads. The browser can only link here;
 * the gateway call carries the session cookie token, and the binary is
 * streamed back preserving Content-Disposition / Content-Type.
 * `?from=staff` (recruiters/admins) proxies the staff endpoint used from
 * Phase 6; the default proxies the owner endpoint.
 */
export const Route = createFileRoute('/api/cv-download/$documentId')({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { gatewayFetch } = await import('@/lib/api.server')
        const { parseErrorResponse } = await import('@/lib/errors')

        const from = new URL(request.url).searchParams.get('from')
        const path =
          from === 'staff'
            ? `/candidates/cv/${params.documentId}/download`
            : `/candidates/me/cv/${params.documentId}/download`

        let res: Response
        try {
          res = await gatewayFetch(path, { method: 'GET' })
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

        const headers = new Headers()
        const disposition = res.headers.get('content-disposition')
        if (disposition) headers.set('Content-Disposition', disposition)
        const contentType = res.headers.get('content-type')
        if (contentType) headers.set('Content-Type', contentType)
        const length = res.headers.get('content-length')
        if (length) headers.set('Content-Length', length)

        return new Response(res.body, { status: 200, headers })
      },
    },
  },
})
