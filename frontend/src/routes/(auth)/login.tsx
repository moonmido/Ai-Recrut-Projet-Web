import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { LoginForm } from '@/features/auth/components/login-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export const Route = createFileRoute('/(auth)/login')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const router = useRouter()
  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Log in</CardTitle>
          <CardDescription>Welcome back to the AI Recruitment Platform.</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm
            onSuccess={async () => {
              await router.invalidate()
              await navigate({ to: '/dashboard' })
            }}
          />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            No account yet?{' '}
            <Link to="/register" className="text-primary underline-offset-4 hover:underline">
              Register
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
