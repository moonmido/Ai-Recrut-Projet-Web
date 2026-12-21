import type * as React from 'react'
import { Link } from '@tanstack/react-router'
import { Briefcase, Sparkles } from 'lucide-react'

/** Two-column auth frame: brand story on the left, form card on the right. */
export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 lg:grid-cols-2 lg:items-stretch lg:py-20">
      <aside className="relative hidden overflow-hidden rounded-3xl border bg-gradient-to-br from-brand-ink to-brand-slate p-10 text-brand-cream lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-20 -top-20 size-64 rounded-full bg-brand-olive/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-brand-mist/20 blur-3xl" />

        <Link to="/" className="relative flex items-center gap-2.5 font-semibold text-brand-cream">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-cream/15 text-brand-cream">
            <Briefcase className="size-4.5" aria-hidden />
          </span>
          AI Recruitment
        </Link>

        <div className="relative flex flex-col gap-4">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-brand-cream/25 px-3 py-1 text-xs text-brand-cream/80">
            <Sparkles className="size-3.5" aria-hidden /> Human-led, AI-assisted
          </span>
          <h2 className="max-w-sm text-3xl font-semibold leading-tight tracking-tight">
            Better matches, clearer decisions.
          </h2>
          <p className="max-w-sm text-sm text-brand-cream/70">
            Candidate profiles, job postings and AI fit scoring in one calm, focused workspace.
          </p>
        </div>

        <p className="relative text-xs text-brand-cream/50">
          Decision support only — every hiring decision is made by people.
        </p>
      </aside>

      <div className="flex flex-col justify-center">
        <div className="surface w-full rounded-3xl p-6 shadow-lg shadow-primary/5 sm:p-8">
          <div className="mb-6 flex flex-col gap-1.5">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {children}
          {footer ? <div className="mt-6 border-t pt-5 text-center text-sm text-muted-foreground">{footer}</div> : null}
        </div>
      </div>
    </div>
  )
}
