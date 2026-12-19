import * as React from 'react'
import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { fieldError } from '@/features/auth/components/auth-form-shared'
import { profileUpdateSchema, type ProfileUpdateInput } from '@/features/candidate/schemas'
import { JOB_TYPE_OPTIONS, WORK_MODE_OPTIONS, type ProfileResponse } from '@/features/candidate/types'
import { updateMyProfileFn } from '@/lib/candidate.functions'

const NONE = '__none__'

function toFormValues(profile: ProfileResponse): ProfileUpdateInput {
  return {
    fullName: profile.fullName ?? '',
    professionalTitle: profile.professionalTitle ?? '',
    summary: profile.summary ?? '',
    phone: profile.phone ?? '',
    location: profile.location ?? '',
    yearsExperience: profile.yearsExperience ?? null,
    preferredJobType: profile.preferredJobType ?? '',
    preferredWorkMode: profile.preferredWorkMode ?? '',
    preferredLocation: profile.preferredLocation ?? '',
    linkedinUrl: profile.linkedinUrl ?? '',
    githubUrl: profile.githubUrl ?? '',
    portfolioUrl: profile.portfolioUrl ?? '',
  }
}

export function ProfileForm({
  profile,
  onSaved,
}: {
  profile: ProfileResponse
  /** Called after a successful save; parent invalidates the route loader. */
  onSaved: () => void | Promise<void>
}) {
  const completion = Math.min(100, Math.max(0, profile.profileCompletion ?? 0))
  const [serverError, setServerError] = React.useState<string | null>(null)

  const form = useForm({
    defaultValues: toFormValues(profile),
    validators: { onChange: profileUpdateSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const result = await updateMyProfileFn({ data: value })
      if (result.ok) {
        toast.success('Profile saved')
        await onSaved()
        return
      }
      const message = result.details.length > 0 ? result.details.join('. ') : result.message
      setServerError(message)
      toast.error(message)
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile details</CardTitle>
        <CardDescription>
          Clearing a field and saving removes it. Your completion score updates when you save here.
        </CardDescription>
        <div className="mt-2 flex items-center gap-3">
          <Progress value={completion} className="max-w-xs" aria-label={`Profile completion ${completion}%`} />
          <span className="text-sm text-muted-foreground">{completion}% complete</span>
        </div>
      </CardHeader>
      <CardContent>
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
            <form.Field name="fullName">
              {(field) => {
                const error = fieldError(field.state.meta.errors)
                return (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="profile-fullName">Full name</Label>
                    <Input id="profile-fullName" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} aria-invalid={!!error} />
                    {error ? <p className="text-sm text-destructive">{error}</p> : null}
                  </div>
                )
              }}
            </form.Field>

            <form.Field name="professionalTitle">
              {(field) => {
                const error = fieldError(field.state.meta.errors)
                return (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="profile-professionalTitle">Professional title</Label>
                    <Input id="profile-professionalTitle" placeholder="e.g. Backend developer" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} aria-invalid={!!error} />
                    {error ? <p className="text-sm text-destructive">{error}</p> : null}
                  </div>
                )
              }}
            </form.Field>

            <form.Field name="phone">
              {(field) => {
                const error = fieldError(field.state.meta.errors)
                return (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="profile-phone">Phone</Label>
                    <Input id="profile-phone" type="tel" autoComplete="tel" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} aria-invalid={!!error} />
                    {error ? <p className="text-sm text-destructive">{error}</p> : null}
                  </div>
                )
              }}
            </form.Field>

            <form.Field name="location">
              {(field) => {
                const error = fieldError(field.state.meta.errors)
                return (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="profile-location">Location</Label>
                    <Input id="profile-location" placeholder="City, Country" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} aria-invalid={!!error} />
                    {error ? <p className="text-sm text-destructive">{error}</p> : null}
                  </div>
                )
              }}
            </form.Field>

            <form.Field name="yearsExperience">
              {(field) => {
                const error = fieldError(field.state.meta.errors)
                return (
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="profile-yearsExperience">Years of experience</Label>
                    <Input
                      id="profile-yearsExperience"
                      type="number"
                      min={0}
                      step={1}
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

            <form.Field name="preferredLocation">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-preferredLocation">Preferred location</Label>
                  <Input id="profile-preferredLocation" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} />
                </div>
              )}
            </form.Field>

            <form.Field name="preferredJobType">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-preferredJobType">Preferred job type</Label>
                  <Select value={field.state.value || NONE} onValueChange={(v) => field.handleChange(v === NONE ? '' : v)}>
                    <SelectTrigger id="profile-preferredJobType">
                      <SelectValue placeholder="Not set" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Not set</SelectItem>
                      {JOB_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>{option.replace(/_/g, ' ')}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>

            <form.Field name="preferredWorkMode">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-preferredWorkMode">Preferred work mode</Label>
                  <Select value={field.state.value || NONE} onValueChange={(v) => field.handleChange(v === NONE ? '' : v)}>
                    <SelectTrigger id="profile-preferredWorkMode">
                      <SelectValue placeholder="Not set" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>Not set</SelectItem>
                      {WORK_MODE_OPTIONS.map((option) => (
                        <SelectItem key={option} value={option}>{option}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>
          </div>

          <form.Field name="summary">
            {(field) => (
              <div className="flex flex-col gap-2">
                <Label htmlFor="profile-summary">Summary</Label>
                <Textarea id="profile-summary" rows={5} placeholder="A short professional summary…" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} />
              </div>
            )}
          </form.Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <form.Field name="linkedinUrl">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-linkedinUrl">LinkedIn URL</Label>
                  <Input id="profile-linkedinUrl" type="url" placeholder="https://…" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} />
                </div>
              )}
            </form.Field>
            <form.Field name="githubUrl">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-githubUrl">GitHub URL</Label>
                  <Input id="profile-githubUrl" type="url" placeholder="https://…" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} />
                </div>
              )}
            </form.Field>
            <form.Field name="portfolioUrl">
              {(field) => (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-portfolioUrl">Portfolio URL</Label>
                  <Input id="profile-portfolioUrl" type="url" placeholder="https://…" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} onBlur={field.handleBlur} />
                </div>
              )}
            </form.Field>
          </div>

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <div>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving…' : 'Save profile'}
                </Button>
              </div>
            )}
          </form.Subscribe>
        </form>
      </CardContent>
    </Card>
  )
}
