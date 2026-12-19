import { z } from 'zod'
import { EMPLOYMENT_TYPES, WORK_MODES } from './types'

/** Public job search. Doubles as the `/jobs` URL search schema and the
 *  listPublishedJobsFn validator. Unknown/invalid values fall back to
 *  "no filter" (.catch) instead of breaking the page.
 *  `status` is intentionally absent: the server fn always sends
 *  status=PUBLISHED so drafts/moderated jobs never leak publicly.
 *  minSalary/maxSalary are NOT supported by the backend search endpoint
 *  (docs mention them, JobController ignores them) — the server fn
 *  applies them to the returned page instead. */
export const jobSearchSchema = z.object({
  q: z.string().trim().max(200).optional().catch(undefined),
  location: z.string().trim().max(200).optional().catch(undefined),
  workMode: z.enum(WORK_MODES).optional().catch(undefined),
  employmentType: z.enum(EMPLOYMENT_TYPES).optional().catch(undefined),
  skill: z.string().trim().max(100).optional().catch(undefined),
  minSalary: z.coerce.number().min(0).optional().catch(undefined),
  maxSalary: z.coerce.number().min(0).optional().catch(undefined),
  page: z.coerce.number().int().min(0).default(0).catch(0),
  size: z.coerce.number().int().min(1).max(24).optional().catch(undefined),
})

export type JobSearch = z.infer<typeof jobSearchSchema>
