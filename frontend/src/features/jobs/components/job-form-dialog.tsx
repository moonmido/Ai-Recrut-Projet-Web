import * as React from 'react'
import { useForm } from '@tanstack/react-form'
import { Loader2, Pencil, Plus, Sparkles, X } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { fieldError } from '@/features/auth/components/auth-form-shared'
import type { GenerateDescriptionResponse } from '@/features/ai/types'
import { jobRequestSchema, type JobRequestInput } from '@/features/jobs/schemas'
import { EMPLOYMENT_TYPES, WORK_MODES, type JobResponse } from '@/features/jobs/types'
import { generateDescriptionFn, improveDescriptionFn } from '@/lib/ai.functions'
import { createJobFn, updateJobFn } from '@/lib/jobs.functions'

const NONE = '__none__'

function toLocalInputValue(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function toFormValues(job: JobResponse | null): JobRequestInput {
  if (!job) {
    return {
      companyName: '',
      title: '',
      description: '',
      location: '',
      workMode: 'ONSITE',
      employmentType: 'FULL_TIME',
      minSalary: null,
      maxSalary: null,
      currency: 'DZD',
      minExperienceYears: 0,
      educationLevel: '',
      applicationDeadline: null,
      requiredSkills: [],
      categories: [],
    }
  }
  return {
    companyName: job.companyName,
    title: job.title,
    description: job.description,
    location: job.location ?? '',
    workMode: (WORK_MODES as readonly string[]).includes(job.workMode ?? '') ? (job.workMode as JobRequestInput['workMode']) : 'ONSITE',
    employmentType: (EMPLOYMENT_TYPES as readonly string[]).includes(job.employmentType ?? '')
      ? (job.employmentType as JobRequestInput['employmentType'])
      : 'FULL_TIME',
    minSalary: job.minSalary,
    maxSalary: job.maxSalary,
    currency: job.currency ?? 'DZD',
    minExperienceYears: job.minExperienceYears ?? 0,
    educationLevel: job.educationLevel ?? '',
    applicationDeadline: job.applicationDeadline ? toLocalInputValue(job.applicationDeadline) : null,
    requiredSkills: job.requiredSkills ?? [],
    categories: job.categories ?? [],
  }
}

/** Generated description plus its responsibilities/requirements sections,
 *  ready to drop into the (single-textarea) description field. */
function composedGeneratedText(response: GenerateDescriptionResponse): string {
  const parts: string[] = []
  if (response.description?.trim()) parts.push(response.description.trim())
  if (response.responsibilities?.length) {
    parts.push(`Responsibilities:\n${response.responsibilities.map((item) => `- ${item}`).join('\n')}`)
  }
  if (response.requirements?.length) {
    parts.push(`Requirements:\n${response.requirements.map((item) => `- ${item}`).join('\n')}`)
  }
  return parts.join('\n\n')
}

function TagInput({
  id,
  label,
  placeholder,
  tags,
  onChange,
}: {
  id: string
  label: string
  placeholder: string
  tags: string[]
  onChange: (tags: string[]) => void
}) {
  const [draft, setDraft] = React.useState('')

  const add = (raw: string) => {
    const value = raw.trim()
    if (!value) return
    if (tags.some((tag) => tag.toLowerCase() === value.toLowerCase())) {
      setDraft('')
      return
    }
    onChange([...tags, value])
    setDraft('')
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {tags.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={`${label} added`}>
          {tags.map((tag) => (
            <li key={tag}>
              <Badge variant="secondary" className="gap-1 pr-1">
                {tag}
                <button
                  type="button"
                  aria-label={`Remove ${tag}`}
                  className="rounded-full p-0.5 hover:bg-foreground/10"
                  onClick={() => onChange(tags.filter((t) => t !== tag))}
                >
                  <X aria-hidden className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add(draft)
            }
          }}
          onBlur={() => add(draft)}
        />
        <Button type="button" variant="outline" onClick={() => add(draft)} disabled={!draft.trim()}>
          Add
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">Press Enter or comma to add each tag.</p>
    </div>
  )
}

type AiPreview =
  | { kind: 'generated'; response: GenerateDescriptionResponse }
  | { kind: 'improved'; text: string }

function aiFailureMessage(status: number, message: string, details: string[]): string {
  const base = details.length > 0 ? details.join('. ') : message
  if (status === 502 || status === 503) {
    return `${base || 'The AI service is temporarily unavailable.'} Your typed description is unchanged — you can keep writing manually.`
  }
  return base || 'AI request failed. Please try again.'
}

export function JobFormDialog({
  job,
  onSaved,
}: {
  /** Null/omitted = create a new draft; a job = edit it in place. */
  job?: JobResponse | null
  onSaved: () => void | Promise<void>
}) {
  const isEdit = !!job
  const [open, setOpen] = React.useState(false)
  const [serverError, setServerError] = React.useState<string | null>(null)
  const [aiBusy, setAiBusy] = React.useState<'generate' | 'improve' | null>(null)
  const [aiError, setAiError] = React.useState<string | null>(null)
  const [aiPreview, setAiPreview] = React.useState<AiPreview | null>(null)

  const form = useForm({
    defaultValues: toFormValues(job ?? null),
    validators: { onChange: jobRequestSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const request: JobRequestInput = {
        ...value,
        location: value.location?.trim() ? value.location : null,
        educationLevel: value.educationLevel?.trim() ? value.educationLevel : null,
        currency: value.currency?.trim() ? value.currency : null,
      }
      const result = isEdit
        ? await updateJobFn({ data: { jobId: job.id, request } })
        : await createJobFn({ data: request })
      if (!result.ok) {
        const message = result.details.length > 0 ? result.details.join('. ') : result.message
        setServerError(message)
        toast.error(message)
        return
      }
      toast.success(isEdit ? 'Job updated' : 'Job created as draft')
      setOpen(false)
      await onSaved()
    },
  })

  const runGenerate = async (values: JobRequestInput) => {
    setAiError(null)
    setAiBusy('generate')
    try {
      const result = await generateDescriptionFn({
        data: {
          title: values.title.trim(),
          companyName: values.companyName.trim() || null,
          location: values.location?.trim() ? values.location : null,
          workMode: values.workMode ?? null,
          requiredSkills: values.requiredSkills?.length ? values.requiredSkills : undefined,
          minExperienceYears: values.minExperienceYears ?? null,
          educationLevel: values.educationLevel?.trim() ? values.educationLevel : null,
        },
      })
      if (!result.ok) {
        const message = aiFailureMessage(result.status, result.message, result.details)
        setAiError(message)
        toast.error(message)
        return
      }
      if (!composedGeneratedText(result.data)) {
        setAiError('The AI returned an empty description. Your typed description is unchanged.')
        return
      }
      setAiPreview({ kind: 'generated', response: result.data })
    } finally {
      setAiBusy(null)
    }
  }

  const runImprove = async (values: JobRequestInput) => {
    setAiError(null)
    setAiBusy('improve')
    try {
      const result = await improveDescriptionFn({ data: { description: values.description.trim() } })
      if (!result.ok) {
        const message = aiFailureMessage(result.status, result.message, result.details)
        setAiError(message)
        toast.error(message)
        return
      }
      // Backend puts the improved text in `description` for this endpoint.
      const text = result.data.improvedDescription?.trim() || result.data.description?.trim() || ''
      if (!text) {
        setAiError('The AI returned an empty description. Your typed description is unchanged.')
        return
      }
      setAiPreview({ kind: 'improved', text })
    } finally {
      setAiBusy(null)
    }
  }

  const applyPreview = () => {
    if (!aiPreview) return
    const text = aiPreview.kind === 'generated' ? composedGeneratedText(aiPreview.response) : aiPreview.text
    form.setFieldValue('description', text)
    setAiPreview(null)
    toast.success('Description updated — review it before saving')
  }

  const textField = (
    name: 'companyName' | 'title' | 'location' | 'currency' | 'educationLevel',
    label: string,
    placeholder?: string,
    required?: boolean,
  ) => (
    <form.Field name={name}>
      {(field) => {
        const error = fieldError(field.state.meta.errors)
        const id = `job-${name}`
        return (
          <div className="flex flex-col gap-2">
            <Label htmlFor={id}>
              {label}
              {required ? ' *' : ''}
            </Label>
            <Input
              id={id}
              placeholder={placeholder}
              value={field.state.value ?? ''}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              aria-invalid={!!error}
            />
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
        )
      }}
    </form.Field>
  )

  const numberField = (
    name: 'minSalary' | 'maxSalary' | 'minExperienceYears',
    label: string,
    placeholder?: string,
  ) => (
    <form.Field name={name}>
      {(field) => {
        const error = fieldError(field.state.meta.errors)
        const id = `job-${name}`
        return (
          <div className="flex flex-col gap-2">
            <Label htmlFor={id}>{label}</Label>
            <Input
              id={id}
              type="number"
              min={0}
              step={name === 'minExperienceYears' ? 1 : 'any'}
              placeholder={placeholder}
              value={field.state.value ?? ''}
              onChange={(e) => field.handleChange(e.target.value === '' ? null : Number(e.target.value))}
              onBlur={field.handleBlur}
              aria-invalid={!!error}
            />
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
        )
      }}
    </form.Field>
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setServerError(null)
          setAiError(null)
          setAiPreview(null)
        }
      }}
    >
      <DialogTrigger asChild>
        {isEdit ? (
          <Button variant="outline" size="sm">
            <Pencil aria-hidden /> Edit
          </Button>
        ) : (
          <Button>
            <Plus aria-hidden /> New job
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? `Edit job — ${job.title}` : 'Create a job'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? job.status === 'PUBLISHED'
                ? 'This job is published; saving updates the live posting immediately.'
                : 'Changes are saved to this job posting.'
              : 'New jobs start as drafts. Publish one when it is ready.'}{' '}
            Fields marked * are required.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void form.handleSubmit()
          }}
          className="flex flex-col gap-4"
          noValidate
        >
          {serverError ? (
            <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {serverError}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            {textField('title', 'Job title', 'e.g. Backend developer', true)}
            {textField('companyName', 'Company', 'e.g. ACME', true)}
            {textField('location', 'Location', 'City, Country')}
            {textField('educationLevel', 'Education level', 'e.g. Bachelor in CS')}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="workMode">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="job-workMode">Work mode</Label>
                  <Select value={field.state.value ?? NONE} onValueChange={(v) => field.handleChange(v === NONE ? null : (v as JobRequestInput['workMode']))}>
                    <SelectTrigger id="job-workMode">
                      <SelectValue placeholder="Not set" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Not set (defaults to onsite)</SelectItem>
                      {WORK_MODES.map((mode) => (
                        <SelectItem key={mode} value={mode}>
                          {mode.charAt(0) + mode.slice(1).toLowerCase()}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>
            <form.Field name="employmentType">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="job-employmentType">Employment type</Label>
                  <Select value={field.state.value ?? NONE} onValueChange={(v) => field.handleChange(v === NONE ? null : (v as JobRequestInput['employmentType']))}>
                    <SelectTrigger id="job-employmentType">
                      <SelectValue placeholder="Not set" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Not set (defaults to full time)</SelectItem>
                      {EMPLOYMENT_TYPES.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type.toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {numberField('minSalary', 'Minimum salary')}
            {numberField('maxSalary', 'Maximum salary')}
            {textField('currency', 'Currency', 'DZD')}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {numberField('minExperienceYears', 'Minimum years of experience')}
            <form.Field name="applicationDeadline">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="job-applicationDeadline">Application deadline (optional)</Label>
                  <Input
                    id="job-applicationDeadline"
                    type="datetime-local"
                    value={field.state.value ? toLocalInputValue(new Date(field.state.value).toISOString()) : ''}
                    onChange={(e) => field.handleChange(e.target.value ? new Date(e.target.value).toISOString() : null)}
                    onBlur={field.handleBlur}
                  />
                </div>
              )}
            </form.Field>
          </div>

          <form.Field name="description">
            {(field) => {
              const error = fieldError(field.state.meta.errors)
              return (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="job-description">Description *</Label>
                  <Textarea
                    id="job-description"
                    rows={8}
                    placeholder="What the role involves, who you are looking for, and what you offer…"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    aria-invalid={!!error}
                  />
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
              )
            }}
          </form.Field>

          {/* AI job-description assistant: previews only, applies on confirm. */}
          <form.Subscribe selector={(state) => state.values}>
            {(values) => (
              <section aria-label="AI description assistant" className="flex flex-col gap-3 rounded-md border bg-muted/40 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles aria-hidden className="size-4 text-muted-foreground" />
                  <span className="text-sm font-medium">AI description assistant</span>
                  <span className="text-xs text-muted-foreground">Decision support only — review before using.</span>
                </div>
                {aiError ? (
                  <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {aiError}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!values.title.trim() || aiBusy !== null}
                    onClick={() => void runGenerate(values)}
                  >
                    {aiBusy === 'generate' ? (
                      <>
                        <Loader2 aria-hidden className="animate-spin" /> Generating…
                      </>
                    ) : (
                      'Generate with AI'
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!values.description.trim() || aiBusy !== null}
                    onClick={() => void runImprove(values)}
                  >
                    {aiBusy === 'improve' ? (
                      <>
                        <Loader2 aria-hidden className="animate-spin" /> Improving…
                      </>
                    ) : (
                      'Improve description'
                    )}
                  </Button>
                </div>
                {!values.title.trim() ? (
                  <p className="text-xs text-muted-foreground">Add a job title to generate a description with AI.</p>
                ) : null}
                {aiPreview ? (
                  <div className="flex flex-col gap-2 rounded-md border bg-background p-3">
                    <p className="text-sm font-medium">
                      {aiPreview.kind === 'generated' ? 'Generated description preview' : 'Improved description preview'}
                    </p>
                    <p className="max-h-48 overflow-y-auto text-sm whitespace-pre-wrap text-muted-foreground">
                      {aiPreview.kind === 'generated' ? composedGeneratedText(aiPreview.response) : aiPreview.text}
                    </p>
                    {aiPreview.kind === 'generated' && aiPreview.response.suggestedExperience?.trim() ? (
                      <p className="text-xs text-muted-foreground">
                        Suggested experience: {aiPreview.response.suggestedExperience.trim()}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" size="sm" onClick={applyPreview}>
                        Use this description
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setAiPreview(null)}>
                        Discard
                      </Button>
                    </div>
                  </div>
                ) : null}
              </section>
            )}
          </form.Subscribe>

          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="requiredSkills">
              {(field) => (
                <TagInput
                  id="job-requiredSkills"
                  label="Required skills"
                  placeholder="e.g. Spring Boot"
                  tags={field.state.value ?? []}
                  onChange={(tags) => field.handleChange(tags)}
                />
              )}
            </form.Field>
            <form.Field name="categories">
              {(field) => (
                <TagInput
                  id="job-categories"
                  label="Categories"
                  placeholder="e.g. Backend"
                  tags={field.state.value ?? []}
                  onChange={(tags) => field.handleChange(tags)}
                />
              )}
            </form.Field>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <form.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create draft job'}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
