import { z } from 'zod'

/** Mirrors backend AnalyzeFromCvRequest: cvDocumentId omitted/null means
 *  "latest CV". */
export const analyzeCvSchema = z.object({
  cvDocumentId: z.uuid('Invalid CV id').nullable().optional(),
})

export type AnalyzeCvInput = z.infer<typeof analyzeCvSchema>
