import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { WORKFLOW } from '@/lib/app/modules'

export function WorkflowStrip() {
  return (
    <section aria-labelledby="workflow-heading" className="flex flex-col gap-4">
      <h2 id="workflow-heading" className="text-sm font-medium text-muted-foreground">
        Intelligence workflow
      </h2>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {WORKFLOW.map((step, i) => (
          <li key={step.stage}>
            <Link
              href={step.href}
              className="group relative flex h-full flex-col gap-3 rounded-2xl border border-border bg-card/60 p-5 backdrop-blur-xl transition hover:border-accent/40 hover:bg-surface/50"
            >
              <div className="flex items-center justify-between">
                <span className="flex size-8 items-center justify-center rounded-full border border-accent/40 font-mono text-xs text-accent">
                  {i + 1}
                </span>
                <ArrowRight
                  className="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-accent"
                  aria-hidden="true"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-heading text-lg font-semibold text-foreground">{step.title}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">{step.body}</span>
              </div>
              {i < WORKFLOW.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute top-9 -right-3 hidden h-px w-3 bg-gradient-to-r from-accent/60 to-transparent lg:block"
                />
              ) : null}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
