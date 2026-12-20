import { z } from 'zod'

/** Mirrors backend AnalyzeFromCvRequest: cvDocumentId omitted/null means
 *  "latest CV". */
export const analyzeCvSchema = z.object({
  cvDocumentId: z.uuid('Invalid CV id').nullable().optional(),
})

export type AnalyzeCvInput = z.infer<typeof analyzeCvSchema>

/** Mirrors backend GenerateDescriptionRequest (title @NotBlank, rest optional). */
export const generateDescriptionSchema = z.object({
  title: z.string().trim().min(1, 'Job title is required').max(200),
  companyName: z.string().trim().max(200).nullable().optional(),
  location: z.string().trim().max(200).nullable().optional(),
  workMode: z.string().trim().max(50).nullable().optional(),
  requiredSkills: z.array(z.string().trim().min(1).max(100)).max(30).optional(),
  minExperienceYears: z.number().int().min(0).max(50).nullable().optional(),
  educationLevel: z.string().trim().max(100).nullable().optional(),
})

export type GenerateDescriptionInput = z.infer<typeof generateDescriptionSchema>

/** Mirrors backend ImproveDescriptionRequest (description @NotBlank). */
export const improveDescriptionSchema = z.object({
  description: z.string().trim().min(1, 'Description is required').max(10000),
})

export type ImproveDescriptionInput = z.infer<typeof improveDescriptionSchema>

/** Mirrors backend MatchRequest (jobId/candidateId @NotNull). Recruiter/admin. */
export const matchSchema = z.object({
  jobId: z.uuid('Invalid job id'),
  candidateId: z.uuid('Invalid candidate id'),
})

export type MatchInput = z.infer<typeof matchSchema>
