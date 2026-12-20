import { z } from 'zod'

/** Mirrors the admin endpoints: PATCH /admin/users/{id}/enabled?enabled=… */
export const setUserEnabledSchema = z.object({
  userId: z.uuid('Invalid user id'),
  enabled: z.boolean(),
})

/** Mirrors PATCH /jobs/{id}/moderate {action:'approve'|'reject'}. */
export const moderateJobSchema = z.object({
  jobId: z.uuid('Invalid job id'),
  action: z.enum(['approve', 'reject']),
})

/** GET /jobs?status=… for the moderation queue (`ALL` = no status param). */
export const adminJobListSchema = z.object({
  status: z.enum(['ALL', 'DRAFT', 'MODERATED', 'PUBLISHED', 'CLOSED']),
  page: z.number().int().min(0).default(0),
  size: z.number().int().min(1).max(100).default(20),
})

export type SetUserEnabledInput = z.infer<typeof setUserEnabledSchema>
export type ModerateJobInput = z.infer<typeof moderateJobSchema>
export type AdminJobListInput = z.infer<typeof adminJobListSchema>
