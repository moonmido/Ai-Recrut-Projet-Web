import { z } from 'zod'

/** Mirrors backend ProfileUpdateRequest constraints (@Size). Every string
 *  field is sent on save (empty string clears a field on the backend;
 *  JSON null does not), so the form holds strings for all of them.
 *  yearsExperience is a number | null: null is ignored by the backend,
 *  so it unfortunately cannot clear a previously set value. */
export const profileUpdateSchema = z.object({
  fullName: z.string().trim().max(200, 'At most 200 characters'),
  professionalTitle: z.string().trim().max(200, 'At most 200 characters'),
  summary: z.string(),
  phone: z.string().trim().max(50, 'At most 50 characters'),
  location: z.string().trim().max(200, 'At most 200 characters'),
  yearsExperience: z.number().int().min(0, 'Cannot be negative').max(100, 'Enter a realistic value').nullable(),
  // preferred* and profile URLs have no backend @Size cap — leave uncapped
  // (URLs legitimately exceed 200 chars) so the UI never rejects valid input.
  preferredJobType: z.string().trim(),
  preferredWorkMode: z.string().trim(),
  preferredLocation: z.string().trim(),
  linkedinUrl: z.string().trim(),
  githubUrl: z.string().trim(),
  portfolioUrl: z.string().trim(),
})

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>

/** Sub-item request bodies. Only skill/language/certification name are
 *  @NotBlank on the backend; the other primary fields are required here
 *  for a meaningful entry. Optional fields may be empty strings. */
export const educationSchema = z.object({
  school: z.string().trim().min(1, 'School is required'),
  degree: z.string().trim(),
  field: z.string().trim(),
  startDate: z.string().trim(),
  endDate: z.string().trim(),
  description: z.string().trim(),
})

export const experienceSchema = z.object({
  company: z.string().trim().min(1, 'Company is required'),
  position: z.string().trim().min(1, 'Position is required'),
  location: z.string().trim(),
  startDate: z.string().trim(),
  endDate: z.string().trim(),
  current: z.boolean(),
  description: z.string().trim(),
})

export const skillSchema = z.object({
  skill: z.string().trim().min(1, 'Skill is required'),
  level: z.string().trim(),
})

export const languageSchema = z.object({
  language: z.string().trim().min(1, 'Language is required'),
  proficiency: z.string().trim(),
})

export const certificationSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  issuer: z.string().trim(),
  issueYear: z.string().trim(),
  url: z.string().trim(),
})

export type EducationInput = z.infer<typeof educationSchema>
export type ExperienceInput = z.infer<typeof experienceSchema>
export type SkillInput = z.infer<typeof skillSchema>
export type LanguageInput = z.infer<typeof languageSchema>
export type CertificationInput = z.infer<typeof certificationSchema>
