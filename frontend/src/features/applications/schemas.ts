import { z } from 'zod'

/** Mirrors backend ApplyRequest (@NotNull jobId; coverLetter/cvDocumentId
 *  optional, unconstrained). Empty cover letter is sent as undefined. */
export const applySchema = z.object({
  jobId: z.uuid('Invalid job id'),
  coverLetter: z.string().trim().max(5000, 'At most 5000 characters').optional(),
  cvDocumentId: z.uuid('Invalid CV id').nullable().optional(),
})

export type ApplyInput = z.infer<typeof applySchema>

/** Candidate status change: WITHDRAWN is the only legal candidate
 *  transition (backend re-enforces this and the state machine, 422). */
export const withdrawSchema = z.object({
  applicationId: z.uuid('Invalid application id'),
  status: z.literal('WITHDRAWN'),
  note: z.string().trim().max(500, 'At most 500 characters').optional(),
})

export type WithdrawInput = z.infer<typeof withdrawSchema>
