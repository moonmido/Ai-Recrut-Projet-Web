import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { CandidateSubnav } from '@/features/candidate/components/candidate-subnav'
import { ProfileForm } from '@/features/candidate/components/profile-form'
import { CandidateSections } from '@/features/candidate/components/profile-sections'
import { getMyProfileFn } from '@/lib/candidate.functions'

export const Route = createFileRoute('/_authenticated/candidate/')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'CANDIDATE') throw redirect({ to: '/dashboard' })
  },
  loader: async () => {
    const result = await getMyProfileFn()
    if (!result.ok) {
      if (result.status === 401) throw redirect({ to: '/login' })
      throw new Error(result.details.length > 0 ? result.details.join('. ') : result.message)
    }
    return result.data
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-64 w-full" />
      <Skeleton className="mt-6 h-48 w-full" />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load your profile</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: CandidateProfilePage,
})

function CandidateProfilePage() {
  const profile = Route.useLoaderData()
  const router = useRouter()
  const invalidate = () => router.invalidate()

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Your profile</h1>
        <CandidateSubnav active="profile" />
      </div>
      <div className="mt-6 flex flex-col gap-6">
        {/* Keyed by profile content so a successful save (loader refetch)
            resets the form defaults to the server values. */}
        <ProfileForm key={JSON.stringify(profile)} profile={profile} onSaved={invalidate} />
        <CandidateSections profile={profile} onChanged={invalidate} />
      </div>
    </div>
  )
}
