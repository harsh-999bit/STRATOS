import Link from 'next/link'
import { ChevronRight } from 'lucide-react'

export function PageHeader({
  title,
  description,
  crumb,
  actions,
  eyebrow,
}: {
  title: string
  description: string
  crumb?: string
  eyebrow?: React.ReactNode
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-4">
        {crumb ? (
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <li>
                <Link href="/app" className="transition-colors hover:text-foreground">
                  Overview
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="size-3.5" />
              </li>
              <li aria-current="page" className="text-foreground">
                {crumb}
              </li>
            </ol>
          </nav>
        ) : null}
        {eyebrow}
        <h1 className="font-heading text-3xl font-bold tracking-tight text-balance md:text-5xl">{title}</h1>
        <p className="max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground md:text-lg">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  )
}

export function DemoBadge({ label = 'Demo data' }: { label?: string }) {
  return (
    <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">{label}</span>
  )
}

export function Panel({ className = '', children }: { className?: string; children: React.ReactNode }) {
  return <section className={`rounded-2xl border border-border bg-card/70 backdrop-blur-xl ${className}`}>{children}</section>
}

export const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-[#1aa0ff] to-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-[0_0_24px_-6px_rgb(0_140_255/0.8),inset_0_1px_0_rgb(234_244_255/0.35)] ring-1 ring-accent/40 transition hover:shadow-[0_0_32px_-4px_rgb(0_213_255/0.7),inset_0_1px_0_rgb(234_244_255/0.35)]'

export const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface/40 px-5 py-2.5 text-sm font-medium text-foreground transition hover:border-accent/40 hover:bg-surface/70'
