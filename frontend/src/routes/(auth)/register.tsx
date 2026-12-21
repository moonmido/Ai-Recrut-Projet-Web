import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { AuthShell } from '@/features/auth/components/auth-shell'
import { RegisterForm } from '@/features/auth/components/register-form'

export const Route = createFileRoute('/(auth)/register')({
  component: RegisterPage,
})

function RegisterPage() {
  const navigate = useNavigate()
  const router = useRouter()
  return (
    <AuthShell
      title="Create your account"
      description="Register as a candidate or a recruiter — it takes a minute."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <RegisterForm
        onSuccess={async () => {
          await router.invalidate()
          await navigate({ to: '/dashboard' })
        }}
      />
    </AuthShell>
  )
}
