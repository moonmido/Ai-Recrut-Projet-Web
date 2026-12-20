import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { RegisterForm } from '@/features/auth/components/register-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const Route = createFileRoute('/(auth)/register')({
  component: RegisterPage,
})

function RegisterPage() {
  const navigate = useNavigate()
  const router = useRouter()
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Create your account</CardTitle>
          <CardDescription>Register as a candidate or a recruiter.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm
            onSuccess={async () => {
              await router.invalidate()
              await navigate({ to: '/dashboard' })
            }}
          />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already registered?{' '}
            <Link to="/login" className="text-primary underline-offset-4 hover:underline">
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
