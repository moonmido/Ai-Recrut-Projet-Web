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

/** Mirrors backend JobRequest (@NotBlank company/title/description; the
 *  rest optional). Doubles as the recruiter job-form schema and the
 *  create/update server-fn validator. Empty optional text is sent as null
 *  by the server fn; `applicationDeadline` is an ISO string or null. */
export const jobRequestSchema = z
  .object({
    companyName: z.string().trim().min(1, 'Company is required').max(200, 'At most 200 characters'),
    title: z.string().trim().min(1, 'Title is required').max(200, 'At most 200 characters'),
    // No backend length cap on description (only @NotBlank) — job posts can
    // legitimately run long, so don't cap here either.
    description: z.string().trim().min(1, 'Description is required'),
    location: z.string().trim().max(200, 'At most 200 characters').nullable().optional(),
    workMode: z.enum(WORK_MODES).nullable().optional(),
    employmentType: z.enum(EMPLOYMENT_TYPES).nullable().optional(),
    minSalary: z.number().min(0, 'Salary cannot be negative').nullable().optional(),
    maxSalary: z.number().min(0, 'Salary cannot be negative').nullable().optional(),
    currency: z.string().trim().max(10, 'At most 10 characters').nullable().optional(),
    minExperienceYears: z.number().int('Whole years only').min(0, 'Cannot be negative').max(50).nullable().optional(),
    educationLevel: z.string().trim().max(100, 'At most 100 characters').nullable().optional(),
    applicationDeadline: z.string().nullable().optional(),
    requiredSkills: z.array(z.string().trim().min(1).max(100)).max(30, 'At most 30 skills'),
    categories: z.array(z.string().trim().min(1).max(100)).max(30, 'At most 30 categories'),
  })
  .refine((value) => value.minSalary == null || value.maxSalary == null || value.minSalary <= value.maxSalary, {
    message: 'Minimum salary cannot be greater than maximum salary',
    path: ['maxSalary'],
  })

export type JobRequestInput = z.infer<typeof jobRequestSchema>
