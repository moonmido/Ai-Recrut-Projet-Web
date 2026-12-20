import * as React from 'react'
import { Link } from '@tanstack/react-router'
import { Loader2, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { CvAnalysisResponse } from '@/features/ai/types'
import type { CvDocumentResponse } from '@/features/candidate/types'
import { analyzeCvFn } from '@/lib/ai.functions'

const LATEST = '__latest__'

function analysisFailureHint(status: number): string {
  if (status === 502 || status === 503) return 'The AI service is temporarily unavailable. Your previous analysis (if any) is shown below unchanged.'
  if (status === 422) return 'No readable text could be extracted from that CV. Try a text-based PDF/DOCX instead of a scanned file.'
  if (status === 404) return 'No CV was found to analyze. Upload a CV first.'
  return 'Please try again in a moment.'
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

export function CvAnalysisView({ analysis }: { analysis: CvAnalysisResponse }) {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{analysis.fullName ?? 'Your CV analysis'}</CardTitle>
          {analysis.professionalTitle ? <CardDescription>{analysis.professionalTitle}</CardDescription> : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          {analysis.summary ? <p className="text-sm whitespace-pre-wrap text-muted-foreground">{analysis.summary}</p> : null}

          <div>
            <h3 className="text-sm font-semibold">Skills found</h3>
            {(analysis.skills ?? []).filter(Boolean).length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(analysis.skills ?? []).filter(Boolean).map((skill) => (
                  <Badge key={skill} variant="secondary">
                    {skill}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">No skills identified.</p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold">Experience</h3>
            {(analysis.experience ?? []).length > 0 ? (
              <ul className="mt-2 flex flex-col divide-y">
                {(analysis.experience ?? []).map((exp, i) => (
                  <li key={i} className="py-3 first:pt-0 last:pb-0">
                    <p className="font-medium">{exp.position ?? 'Role'}</p>
                    <p className="text-sm text-muted-foreground">
                      {[exp.company, exp.period].filter(Boolean).join(' · ') || null}
                    </p>
                    {exp.description ? <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{exp.description}</p> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">No experience identified.</p>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold">Education</h3>
            {(analysis.education ?? []).length > 0 ? (
              <ul className="mt-2 flex flex-col divide-y">
                {(analysis.education ?? []).map((edu, i) => (
                  <li key={i} className="py-3 first:pt-0 last:pb-0">
                    <p className="font-medium">{edu.school ?? 'School'}</p>
                    <p className="text-sm text-muted-foreground">
                      {[edu.degree, edu.field, edu.period].filter(Boolean).join(' · ') || null}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">No education identified.</p>
            )}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold">Languages</h3>
              <div className="mt-2">
                <TextList items={analysis.languages} empty="No languages identified." />
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold">Certifications</h3>
              <div className="mt-2">
                <TextList items={analysis.certifications} empty="No certifications identified." />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Suggestions</CardTitle>
          <CardDescription>
            Advice only — this analysis supports your job search and never makes hiring decisions for you.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TextList items={analysis.suggestions} empty="No suggestions returned." />
        </CardContent>
      </Card>
    </div>
  )
}

export function CvAnalysisSection({
  initialAnalysis,
  cvs,
}: {
  initialAnalysis: CvAnalysisResponse | null
  cvs: CvDocumentResponse[]
}) {
  const [analysis, setAnalysis] = React.useState<CvAnalysisResponse | null>(initialAnalysis)
  const [selected, setSelected] = React.useState(LATEST)
  const [analyzing, setAnalyzing] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const analyze = async () => {
    setError(null)
    setAnalyzing(true)
    try {
      const result = await analyzeCvFn({ data: { cvDocumentId: selected === LATEST ? null : selected } })
      if (!result.ok) {
        const base = result.details.length > 0 ? result.details.join('. ') : result.message
        const message = `${base} ${analysisFailureHint(result.status)}`
        setError(message)
        toast.error(message)
        return
      }
      setAnalysis(result.data)
      toast.success('CV analysis complete')
    } catch {
      const message = `Could not reach the analysis service. ${analysisFailureHint(503)}`
      setError(message)
      toast.error(message)
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Analyze a CV</CardTitle>
          <CardDescription>
            The AI reads the selected CV (or your latest upload) and summarizes skills, experience and education.
            Analysis can take a moment and may be unavailable when the AI provider is down — nothing is fabricated in
            that case.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error ? (
            <p role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {cvs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No CVs uploaded yet.{' '}
              <Link to="/candidate/cv" className="underline underline-offset-4">
                Upload a CV first
              </Link>
              , then come back to analyze it.
            </p>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="ai-cv-select">CV to analyze</Label>
                <Select value={selected} onValueChange={setSelected} disabled={analyzing}>
                  <SelectTrigger id="ai-cv-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={LATEST}>Latest CV</SelectItem>
                    {cvs.map((cv) => (
                      <SelectItem key={cv.id} value={cv.id}>
                        {cv.originalFileName ?? 'CV'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={() => void analyze()} disabled={analyzing}>
                {analyzing ? (
                  <>
                    <Loader2 aria-hidden className="animate-spin" /> Analyzing… this can take a moment
                  </>
                ) : (
                  <>
                    <Sparkles aria-hidden /> Analyze CV
                  </>
                )}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {analysis ? (
        <CvAnalysisView analysis={analysis} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No analysis yet</CardTitle>
            <CardDescription>
              Run an analysis above and the result will appear here. Once saved, your latest completed analysis loads
              automatically on this page.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}
