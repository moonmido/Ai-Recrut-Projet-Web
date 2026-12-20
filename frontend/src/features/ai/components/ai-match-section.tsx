import * as React from 'react'
import { Link } from '@tanstack/react-router'
import { Loader2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import type { MatchResponse, Recommendation } from '@/features/ai/types'
import { candidateDisplayName } from '@/features/candidate/format'
import type { ProfileResponse } from '@/features/candidate/types'
import { matchCandidateFn } from '@/lib/ai.functions'

function matchFailureHint(status: number): string {
  if (status === 502 || status === 503)
    return 'The AI service is temporarily unavailable, so no score was produced. Try again later — nothing is estimated in its place.'
  if (status === 403) return 'This match is only available for your own jobs.'
  if (status === 404) return 'The job or candidate could no longer be found.'
  if (status === 422) return 'The candidate profile has no readable content to match against yet.'
  return 'Please try again in a moment.'
}

function SkillChips({ items, empty, variant }: { items: string[] | null; empty: string; variant: 'secondary' | 'outline' }) {
  const list = (items ?? []).filter((item) => item.trim() !== '')
  if (list.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((item, i) => (
        <Badge key={`${item}-${i}`} variant={variant}>
          {item}
        </Badge>
      ))}
    </div>
  )
}

function TextList({ items, empty }: { items: string[] | null; empty: string }) {
  const list = (items ?? []).filter((item) => item.trim() !== '')
  if (list.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <ul className="list-disc pl-5 text-sm text-muted-foreground">
      {list.map((item, i) => (
        <li key={`${item}-${i}`}>{item}</li>
      ))}
    </ul>
  )
}

export function MatchResultCard({ match }: { match: MatchResponse }) {
  const score = Math.min(100, Math.max(0, match.score))
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Match score</span>
        <span className="font-medium">{match.score}/100</span>
      </div>
      <Progress value={score} aria-label={`AI match score ${score} of 100`} />
      {match.explanation ? <p className="text-sm whitespace-pre-wrap">{match.explanation}</p> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <h4 className="text-sm font-semibold">Matched skills</h4>
          <div className="mt-2">
            <SkillChips items={match.matchedSkills} empty="None reported." variant="secondary" />
          </div>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Missing skills</h4>
          <div className="mt-2">
            <SkillChips items={match.missingSkills} empty="None reported." variant="outline" />
          </div>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Strengths</h4>
          <div className="mt-2">
            <TextList items={match.strengths} empty="None reported." />
          </div>
        </div>
        <div>
          <h4 className="text-sm font-semibold">Gaps</h4>
          <div className="mt-2">
            <TextList items={match.gaps} empty="None reported." />
          </div>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        AI scores are decision support only; hiring decisions are made by people. Running a match saves it to this
        job&apos;s recommendations.
      </p>
    </div>
  )
}

/** "Run AI match" for one job+candidate pair. Synchronous: may take a
 *  while, and degrades with an explicit message when the provider is down. */
export function AiMatchRunner({
  jobId,
  candidateId,
  onMatched,
}: {
  jobId: string
  candidateId: string
  onMatched?: () => void | Promise<void>
}) {
  const [match, setMatch] = React.useState<MatchResponse | null>(null)
  const [running, setRunning] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const run = async () => {
    setError(null)
    setRunning(true)
    try {
      const result = await matchCandidateFn({ data: { jobId, candidateId } })
      if (!result.ok) {
        const base = result.details.length > 0 ? result.details.join('. ') : result.message
        const message = `${base} ${matchFailureHint(result.status)}`
        setError(message)
        toast.error(message)
        return
      }
      setMatch(result.data)
      toast.success('AI match complete')
      await onMatched?.()
    } catch {
      const message = `Could not reach the AI service. ${matchFailureHint(503)}`
      setError(message)
      toast.error(message)
    } finally {
      setRunning(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI match for this job</CardTitle>
        <CardDescription>
          Scores this candidate against the job posting. This can take a moment; if the AI provider is unavailable no
          score is produced.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <div>
          <Button onClick={() => void run()} disabled={running}>
            {running ? (
              <>
                <Loader2 aria-hidden className="animate-spin" /> Matching… this can take a moment
              </>
            ) : (
              <>
                <Sparkles aria-hidden /> Run AI match
              </>
            )}
          </Button>
        </div>
        {match ? <MatchResultCard match={match} /> : null}
      </CardContent>
    </Card>
  )
}

/** Persisted recommendations for a job (score DESC). Only previously
 *  computed matches appear here — running a match above adds a new one.
 *  `candidateName` is often empty, so names fall back to the candidate
 *  lookup map built by the route loader, then to a short id. */
export function RecommendationsList({
  recommendations,
  candidateById,
  jobId,
}: {
  recommendations: Recommendation[]
  candidateById: Map<string, ProfileResponse>
  jobId: string
}) {
  const sorted = [...recommendations].sort((a, b) => b.score - a.score)
  return (
    <Card>
      <CardHeader>
        <CardTitle>AI recommendations</CardTitle>
        <CardDescription>
          Candidates previously matched against this job, highest score first. Recommendations never compute new
          matches — use “Run AI match” on an application to score someone new.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No matches computed for this job yet. Review an application below and run an AI match to create the first
            recommendation.
          </p>
        ) : (
          sorted.map((rec) => {
            const profile = candidateById.get(rec.candidateId)
            const name =
              rec.candidateName?.trim() || candidateDisplayName(profile, rec.candidateId)
            const score = Math.min(100, Math.max(0, rec.score))
            return (
              <div key={`${rec.candidateId}-${rec.score}`} className="flex flex-col gap-2 border-b pb-4 last:border-b-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <Link
                    to="/recruiter/candidates/$candidateId"
                    params={{ candidateId: rec.candidateId }}
                    search={{ jobId, cvDocumentId: undefined }}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {name}
                  </Link>
                  <span className="text-sm text-muted-foreground">{rec.score}/100</span>
                </div>
                <Progress value={score} aria-label={`Recommendation score ${score} of 100 for ${name}`} />
                {rec.explanation ? <p className="text-sm whitespace-pre-wrap text-muted-foreground">{rec.explanation}</p> : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold">Matched skills</p>
                    <div className="mt-1.5">
                      <SkillChips items={rec.matchedSkills} empty="None reported." variant="secondary" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-semibold">Missing skills</p>
                    <div className="mt-1.5">
                      <SkillChips items={rec.missingSkills} empty="None reported." variant="outline" />
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </CardContent>
    </Card>
  )
}
