import { createFileRoute, redirect } from '@tanstack/react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { CvAnalysisSection } from '@/features/ai/components/cv-analysis-section'
import { CandidateSubnav } from '@/features/candidate/components/candidate-subnav'
import { getLatestAnalysisFn } from '@/lib/ai.functions'
import { listMyCvsFn } from '@/lib/candidate.functions'

export const Route = createFileRoute('/_authenticated/candidate/ai-analysis')({
  beforeLoad: ({ context }) => {
    if (context.user.role !== 'CANDIDATE') throw redirect({ to: '/dashboard' })
  },
  loader: async () => {
    const [analysisResult, cvsResult] = await Promise.all([getLatestAnalysisFn(), listMyCvsFn()])
    if (!cvsResult.ok) {
      if (cvsResult.status === 401) throw redirect({ to: '/login' })
      throw new Error(cvsResult.details.length > 0 ? cvsResult.details.join('. ') : cvsResult.message)
    }
    // 404 = no completed analysis yet -> empty state (not an error page).
    // Other failures (502/503/500) also degrade to "none yet": the section
    // lets the candidate run a fresh analysis, which surfaces its own error.
    const initialAnalysis = analysisResult.ok ? analysisResult.data : null
    if (!analysisResult.ok && analysisResult.status === 401) throw redirect({ to: '/login' })
    return { initialAnalysis, cvs: cvsResult.data }
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Skeleton className="h-9 w-48" />
      <Skeleton className="mt-6 h-48 w-full" />
      <Skeleton className="mt-6 h-64 w-full" />
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-4xl px-4 py-16">
      <h1 className="text-2xl font-bold tracking-tight">Could not load AI CV analysis</h1>
      <p role="alert" className="mt-2 max-w-xl text-muted-foreground">
        {(error instanceof Error && error.message) || 'Please try again in a moment.'}
      </p>
    </div>
  ),
  component: AiAnalysisPage,
})

function AiAnalysisPage() {
  const { initialAnalysis, cvs } = Route.useLoaderData()

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">AI CV analysis</h1>
        <CandidateSubnav active="ai-analysis" />
      </div>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        An AI summary of your CV to support your job search — decision support only. Recruiters make hiring decisions,
        and this analysis never blocks an application.
      </p>
      <div className="mt-6">
        <CvAnalysisSection initialAnalysis={initialAnalysis} cvs={cvs} />
      </div>
    </div>
  )
}
