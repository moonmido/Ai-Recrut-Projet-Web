import * as React from 'react'
import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loginSchema } from '@/features/auth/schemas'
import { loginFn } from '@/lib/auth.functions'
import { fieldError, formatAuthFailure } from './auth-form-shared'

export function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [serverError, setServerError] = React.useState<string | null>(null)

  const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onChange: loginSchema },
    onSubmit: async ({ value }) => {
      setServerError(null)
      const result = await loginFn({ data: value })
      if (result.ok) {
        toast.success('Welcome back')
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

      <form.Field name="email">
        {(field) => {
          const error = fieldError(field.state.meta.errors)
          return (
            <div className="flex flex-col gap-2">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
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
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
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

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Logging in…' : 'Log in'}
          </Button>
        )}
      </form.Subscribe>
    </form>
  )
}
