import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { AuthShell } from '@/features/auth/components/auth-shell'
import { LoginForm } from '@/features/auth/components/login-form'

export const Route = createFileRoute('/(auth)/login')({
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const router = useRouter()
  return (
    <AuthShell
      title="Welcome back"
      description="Log in to continue to your recruitment workspace."
      footer={
        <>
          No account yet?{' '}
          <Link to="/register" className="font-medium text-primary underline-offset-4 hover:underline">
            Create one
          </Link>
        </>
      }
    >
      <LoginForm
        onSuccess={async () => {
          await router.invalidate()
          await navigate({ to: '/dashboard' })
        }}
      />
    </AuthShell>
  )
}
