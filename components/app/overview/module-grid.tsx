import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { MODULES } from '@/lib/app/modules'

export function ModuleGrid() {
  return (
    <section aria-labelledby="modules-heading" className="flex flex-col gap-4">
      <h2 id="modules-heading" className="text-sm font-medium text-muted-foreground">
        Intelligence modules
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => {
          const Icon = m.icon
          return (
            <li key={m.id}>
              <Link
                href={m.href}
                className="group flex h-full flex-col gap-5 rounded-2xl border border-border bg-card/60 p-6 backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface/50 hover:shadow-[0_20px_48px_-24px_rgb(0_140_255/0.6)]"
              >
                <div className="flex items-start justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-accent ring-1 ring-accent/25">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground transition-colors group-hover:text-accent">
                    {m.stage}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="font-heading text-lg font-semibold text-foreground">{m.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{m.description}</p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
