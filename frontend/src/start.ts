import { createCsrfMiddleware, createStart } from '@tanstack/react-start'

// Server functions are same-origin RPC endpoints; validate Origin /
// Sec-Fetch-Site on them. Server routes (/api/cv-upload, /api/cv-download)
// are plain HTTP handlers and are intentionally not filtered in.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === 'serverFn',
})

export const startInstance = createStart(() => ({
  requestMiddleware: [csrfMiddleware],
}))
