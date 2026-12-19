import * as React from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  certificationSchema,
  educationSchema,
  experienceSchema,
  languageSchema,
  skillSchema,
} from '@/features/candidate/schemas'
import { formatDateRange } from '@/features/candidate/format'
import type {
  CertificationResponse,
  EducationResponse,
  ExperienceResponse,
  LanguageResponse,
  ProfileResponse,
  SkillResponse,
} from '@/features/candidate/types'
import { addProfileItemFn, deleteProfileItemFn, type CandidateResult } from '@/lib/candidate.functions'

type FieldKind = 'text' | 'textarea' | 'checkbox'
interface FieldConfig {
  name: string
  label: string
  kind: FieldKind
  placeholder?: string
}

type FormValues = Record<string, string | boolean>

const EMPTY: FormValues = {}

function initialValues(fields: FieldConfig[]): FormValues {
  const values: FormValues = { ...EMPTY }
  for (const field of fields) values[field.name] = field.kind === 'checkbox' ? false : ''
  return values
}

interface SectionProps<T> {
  title: string
  description: string
  kind: 'educations' | 'experiences' | 'skills' | 'languages' | 'certifications'
  items: T[]
  fields: FieldConfig[]
  schema: z.ZodTypeAny
  renderItem: (item: T) => { title: string; subtitle?: string | null; meta?: string | null; description?: string | null; badge?: string | null }
  onChanged: () => void | Promise<void>
}

function Section<T extends { id: string }>({ title, description, kind, items, fields, schema, renderItem, onChanged }: SectionProps<T>) {
  const [open, setOpen] = React.useState(false)
  const [values, setValues] = React.useState<FormValues>(() => initialValues(fields))
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [submitting, setSubmitting] = React.useState(false)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)
  const [deleting, setDeleting] = React.useState(false)

  const submitAdd = async () => {
    const parsed = schema.safeParse(values)
    if (!parsed.success) {
      const map: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '')
        if (!map[key]) map[key] = issue.message
      }
      setErrors(map)
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      const result = (await addProfileItemFn({
        data: { kind, data: parsed.data },
      } as never)) as CandidateResult<ProfileResponse>
      if (!result.ok) {
        const message = result.details.length > 0 ? result.details.join('. ') : result.message
        toast.error(message)
        return
      }
      toast.success(`${title.replace(/s$/, '')} added`)
      setValues(initialValues(fields))
      setOpen(false)
      await onChanged()
    } catch {
      toast.error('Could not add this item. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const confirmDelete = async () => {
    if (!deletingId) return
    setDeleting(true)
    try {
      const result = await deleteProfileItemFn({ data: { kind, itemId: deletingId } })
      if (!result.ok) {
        const message = result.details.length > 0 ? result.details.join('. ') : result.message
        toast.error(message)
        return
      }
      toast.success('Item deleted')
      setDeletingId(null)
      await onChanged()
    } catch {
      toast.error('Could not delete this item. Please try again.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next)
            if (!next) {
              setValues(initialValues(fields))
              setErrors({})
            }
          }}
        >
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus aria-hidden /> Add
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add {title.replace(/s$/, '').toLowerCase()}</DialogTitle>
              <DialogDescription>Entries can be deleted and re-added, but not edited.</DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void submitAdd()
              }}
              className="flex flex-col gap-4"
              noValidate
            >
              {fields.map((field) => (
                <div key={field.name} className="flex flex-col gap-2">
                  {field.kind === 'checkbox' ? (
                    <Label className="flex items-center gap-2 font-normal">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={values[field.name] === true}
                        onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.checked }))}
                      />
                      {field.label}
                    </Label>
                  ) : (
                    <>
                      <Label htmlFor={`add-${kind}-${field.name}`}>{field.label}</Label>
                      {field.kind === 'textarea' ? (
                        <Textarea
                          id={`add-${kind}-${field.name}`}
                          rows={3}
                          placeholder={field.placeholder}
                          value={String(values[field.name] ?? '')}
                          onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                          aria-invalid={!!errors[field.name]}
                        />
                      ) : (
                        <Input
                          id={`add-${kind}-${field.name}`}
                          placeholder={field.placeholder}
                          value={String(values[field.name] ?? '')}
                          onChange={(e) => setValues((v) => ({ ...v, [field.name]: e.target.value }))}
                          aria-invalid={!!errors[field.name]}
                        />
                      )}
                    </>
                  )}
                  {errors[field.name] ? <p className="text-sm text-destructive">{errors[field.name]}</p> : null}
                </div>
              ))}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Adding…' : 'Add'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing here yet.</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {items.map((item) => {
              const rendered = renderItem(item)
              return (
                <li key={item.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{rendered.title}</p>
                    {rendered.subtitle ? <p className="text-sm text-muted-foreground">{rendered.subtitle}</p> : null}
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {rendered.meta ? <span className="text-xs text-muted-foreground">{rendered.meta}</span> : null}
                      {rendered.badge ? <Badge variant="secondary">{rendered.badge}</Badge> : null}
                    </div>
                    {rendered.description ? (
                      <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{rendered.description}</p>
                    ) : null}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${rendered.title}`}
                    onClick={() => setDeletingId(item.id)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>

      <AlertDialog open={deletingId !== null} onOpenChange={(next) => !next && setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this item?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the entry from your profile. You can add it again afterwards if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); void confirmDelete() }} disabled={deleting}>
              {deleting ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

export function CandidateSections({
  profile,
  onChanged,
}: {
  profile: ProfileResponse
  onChanged: () => void | Promise<void>
}) {
  return (
    <div className="flex flex-col gap-6">
      <Section<EducationResponse>
        title="Educations"
        description="Schools, degrees and fields of study."
        kind="educations"
        items={profile.educations ?? []}
        schema={educationSchema}
        onChanged={onChanged}
        fields={[
          { name: 'school', label: 'School', kind: 'text' },
          { name: 'degree', label: 'Degree', kind: 'text', placeholder: 'e.g. MSc, Licence…' },
          { name: 'field', label: 'Field of study', kind: 'text' },
          { name: 'startDate', label: 'Start date', kind: 'text', placeholder: '2020 or 2020-09' },
          { name: 'endDate', label: 'End date', kind: 'text', placeholder: '2023 or 2023-06' },
          { name: 'description', label: 'Description', kind: 'textarea' },
        ]}
        renderItem={(item) => ({
          title: item.school ?? 'Education',
          subtitle: [item.degree, item.field].filter(Boolean).join(' · ') || null,
          meta: formatDateRange(item.startDate, item.endDate),
          description: item.description,
        })}
      />

      <Section<ExperienceResponse>
        title="Experiences"
        description="Work history, most recent first is up to you to order."
        kind="experiences"
        items={profile.experiences ?? []}
        schema={experienceSchema}
        onChanged={onChanged}
        fields={[
          { name: 'position', label: 'Position', kind: 'text' },
          { name: 'company', label: 'Company', kind: 'text' },
          { name: 'location', label: 'Location', kind: 'text' },
          { name: 'startDate', label: 'Start date', kind: 'text', placeholder: '2021 or 2021-03' },
          { name: 'endDate', label: 'End date', kind: 'text', placeholder: 'Leave empty if current' },
          { name: 'current', label: 'I currently work here', kind: 'checkbox' },
          { name: 'description', label: 'Description', kind: 'textarea' },
        ]}
        renderItem={(item) => ({
          title: item.position ?? 'Experience',
          subtitle: item.company,
          meta: [item.location, formatDateRange(item.startDate, item.endDate, item.current ?? false)].filter(Boolean).join(' · ') || null,
          description: item.description,
          badge: item.current ? 'Current' : null,
        })}
      />

      <Section<SkillResponse>
        title="Skills"
        description="Skills recruiters can match against."
        kind="skills"
        items={profile.skills ?? []}
        schema={skillSchema}
        onChanged={onChanged}
        fields={[
          { name: 'skill', label: 'Skill', kind: 'text', placeholder: 'e.g. React' },
          { name: 'level', label: 'Level (optional)', kind: 'text', placeholder: 'e.g. Advanced' },
        ]}
        renderItem={(item) => ({ title: item.skill, badge: item.level })}
      />

      <Section<LanguageResponse>
        title="Languages"
        description="Languages you can work in."
        kind="languages"
        items={profile.languages ?? []}
        schema={languageSchema}
        onChanged={onChanged}
        fields={[
          { name: 'language', label: 'Language', kind: 'text', placeholder: 'e.g. French' },
          { name: 'proficiency', label: 'Proficiency (optional)', kind: 'text', placeholder: 'Native, Fluent, B2…' },
        ]}
        renderItem={(item) => ({ title: item.language, badge: item.proficiency })}
      />

      <Section<CertificationResponse>
        title="Certifications"
        description="Certifications and credentials."
        kind="certifications"
        items={profile.certifications ?? []}
        schema={certificationSchema}
        onChanged={onChanged}
        fields={[
          { name: 'name', label: 'Name', kind: 'text' },
          { name: 'issuer', label: 'Issuer', kind: 'text' },
          { name: 'issueYear', label: 'Issue year', kind: 'text', placeholder: '2024' },
          { name: 'url', label: 'URL (optional)', kind: 'text', placeholder: 'https://…' },
        ]}
        renderItem={(item) => ({
          title: item.name,
          subtitle: item.issuer,
          meta: item.issueYear,
          badge: item.url ? 'Credential linked' : null,
        })}
      />
    </div>
  )
}
