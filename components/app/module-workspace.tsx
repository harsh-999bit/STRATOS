import Link from 'next/link'
import { ArrowLeft, ArrowRight, CircleDashed } from 'lucide-react'
import { MODULES, getModule } from '@/lib/app/modules'
import { PageHeader, Panel, secondaryButton } from './page-header'

export function ModuleWorkspace({ moduleId }: { moduleId: string }) {
  const mod = getModule(moduleId)
  const Icon = mod.icon
  const index = MODULES.findIndex((m) => m.id === moduleId)
  const prev = MODULES[(index - 1 + MODULES.length) % MODULES.length]
  const next = MODULES[(index + 1) % MODULES.length]

  return (
    <div className="flex flex-1 flex-col gap-10">
      <PageHeader
        crumb={mod.title}
        eyebrow={
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/15 text-accent ring-1 ring-accent/25">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{mod.stage}</span>
            <span className="rounded-full border border-border px-2.5 py-0.5 text-[11px] text-muted-foreground">
              In development
            </span>
          </div>
        }
        title={mod.title}
        description={mod.description}
        actions={
          <Link href="/app" className={secondaryButton}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Overview
          </Link>
        }
      />

      <div className="grid flex-1 gap-3 lg:grid-cols-[22rem_1fr]">
        <Panel className="flex flex-col gap-6 p-6">
          <div className="flex flex-col gap-1">
            <h2 className="font-heading text-base font-semibold text-foreground">Inputs</h2>
            <p className="text-sm text-muted-foreground">What this module will work from.</p>
          </div>
          <ul className="flex flex-col gap-2">
            {mod.inputs.map((input) => (
              <li
                key={input}
                className="flex items-start gap-3 rounded-xl border border-dashed border-border bg-background/30 px-4 py-3 text-sm leading-relaxed text-foreground/85"
              >
                <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                {input}
              </li>
            ))}
          </ul>
        </Panel>

        <Panel className="relative flex min-h-96 flex-col overflow-hidden p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(rgb(234_244_255/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(234_244_255/0.04)_1px,transparent_1px)] [background-size:32px_32px]"
          />
          <div className="relative flex items-center justify-between gap-4">
            <h2 className="font-heading text-base font-semibold text-foreground">Working area</h2>
            <span className="font-mono text-[11px] text-muted-foreground">Empty</span>
          </div>
          <div className="relative flex flex-1 flex-col items-center justify-center gap-6 py-12 text-center">
            <span className="flex size-16 items-center justify-center rounded-2xl border border-accent/30 bg-card text-accent shadow-[0_0_48px_-12px_rgb(0_213_255/0.5)]">
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <div className="flex max-w-md flex-col gap-2">
              <p className="font-heading text-xl font-semibold text-foreground">This workspace is being built</p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                The interactive tools for this module arrive in the next development step. When ready, this area will
                produce:
              </p>
            </div>
            <ul className="flex flex-wrap justify-center gap-2">
              {mod.outputs.map((output) => (
                <li key={output} className="rounded-full border border-border bg-background/40 px-3.5 py-1.5 text-xs text-foreground/80">
                  {output}
                </li>
              ))}
            </ul>
          </div>
        </Panel>
      </div>

      <nav aria-label="Module navigation" className="grid gap-3 sm:grid-cols-2">
        <Link
          href={prev.href}
          className="group flex items-center gap-4 rounded-2xl border border-border bg-card/60 p-5 transition hover:border-accent/40 hover:bg-surface/50"
        >
          <ArrowLeft className="size-4 text-muted-foreground transition group-hover:-translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">Previous module</span>
            <span className="text-sm font-medium text-foreground">{prev.title}</span>
          </div>
        </Link>
        <Link
          href={next.href}
          className="group flex items-center justify-end gap-4 rounded-2xl border border-border bg-card/60 p-5 text-right transition hover:border-accent/40 hover:bg-surface/50"
        >
          <div className="flex flex-col">
            <span className="text-xs text-muted-foreground">Next module</span>
            <span className="text-sm font-medium text-foreground">{next.title}</span>
          </div>
          <ArrowRight className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
        </Link>
      </nav>
    </div>
  )
}
