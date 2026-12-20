import { z } from 'zod'

/** Mirrors backend constraints: email format, password 8–100 chars.
 *  Register role is CANDIDATE | RECRUITER only (admin self-registration is forbidden). */
export const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be at most 100 characters'),
  role: z.enum(['CANDIDATE', 'RECRUITER'], { message: 'Select an account type' }),
  // Backend imposes no length cap on fullName — don't invent one.
  fullName: z.string().optional(),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
