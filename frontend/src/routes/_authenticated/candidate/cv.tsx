import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { CandidateSubnav } from '@/features/candidate/components/candidate-subnav'
import { CvSection } from '@/features/candidate/components/cv-section'
import { listMyCvsFn } from '@/lib/candidate.functions'

export const Route = createFileRoute('/_authenticated/candidate/cv')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'CANDIDATE') throw redirect({ to: '/dashboard' })
  },
  loader: async () => {
    const result = await listMyCvsFn()
    if (!result.ok) {
      if (result.status === 401) throw redirect({ to: '/login' })
      throw new Error(result.details.length > 0 ? result.details.join('. ') : result.message)
    }
    return result.data
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-48 w-full" />
      <Skeleton className="mt-6 h-48 w-full" />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load your CVs</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: CandidateCvPage,
})

function CandidateCvPage() {
  const cvs = Route.useLoaderData()
  const router = useRouter()

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Your CV</h1>
        <CandidateSubnav active="cv" />
      </div>
      <div className="mt-6">
        <CvSection cvs={cvs} onChanged={() => router.invalidate()} />
      </div>
    </div>
  )
}
