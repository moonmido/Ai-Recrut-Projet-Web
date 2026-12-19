import * as React from 'react'
import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { registerSchema, type RegisterInput } from '@/features/auth/schemas'
import { registerFn } from '@/lib/auth.functions'
import { fieldError, formatAuthFailure } from './auth-form-shared'

export function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const [serverError, setServerError] = React.useState<string | null>(null)

  const form = useForm({
    defaultValues: { email: '', password: '', role: 'CANDIDATE', fullName: '' } as RegisterInput,
    validators: { onChange: registerSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const result = await registerFn({ data: value })
      if (result.ok) {
        toast.success('Account created')
        onSuccess()
        return
      }
      const message = formatAuthFailure(result.status, result.message, result.details)
      setServerError(message)
      toast.error(message)
    },
  })

  return (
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

      <form.Field name="fullName">
        {(field) => (
          <div className="flex flex-col gap-2">
            <Label htmlFor="register-fullName">Full name</Label>
            <Input
              id="register-fullName"
              type="text"
              autoComplete="name"
              value={field.state.value ?? ''}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
            />
          </div>
        )}
      </form.Field>

      <form.Field name="email">
        {(field) => {
          const error = fieldError(field.state.meta.errors)
          return (
            <div className="flex flex-col gap-2">
              <Label htmlFor="register-email">Email</Label>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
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

      <form.Field name="password">
        {(field) => {
          const error = fieldError(field.state.meta.errors)
          return (
            <div className="flex flex-col gap-2">
              <Label htmlFor="register-password">Password</Label>
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                aria-invalid={!!error}
              />
              <p className="text-xs text-muted-foreground">8–100 characters.</p>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
          )
        }}
      </form.Field>

      <form.Field name="role">
        {(field) => {
          const error = fieldError(field.state.meta.errors)
          return (
            <div className="flex flex-col gap-2">
              <Label htmlFor="register-role">Account type</Label>
              <Select value={field.state.value} onValueChange={(v) => field.handleChange(v as RegisterInput['role'])}>
                <SelectTrigger id="register-role" aria-invalid={!!error}>
                  <SelectValue placeholder="Select an account type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CANDIDATE">Candidate</SelectItem>
                  <SelectItem value="RECRUITER">Recruiter</SelectItem>
                </SelectContent>
              </Select>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
          )
        }}
      </form.Field>

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create account'}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
