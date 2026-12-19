import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { DEMO_SCENARIOS } from '@/lib/app/demo-data'
import { DemoBadge, Panel } from '../page-header'

export function RecentScenarios() {
  return (
    <Panel className="flex flex-col gap-5 p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-heading text-lg font-semibold text-foreground">Recent scenarios</h2>
        <DemoBadge />
      </div>
      <ul className="flex flex-col divide-y divide-border">
        {DEMO_SCENARIOS.map((s) => (
          <li key={s.name}>
            <Link
              href="/app/scenarios"
              className="group -mx-2 flex items-center justify-between gap-4 rounded-lg px-2 py-3.5 transition hover:bg-surface/40"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="truncate text-sm font-medium text-foreground">{s.name}</span>
                <span className="text-xs text-muted-foreground">{`${s.type} · ${s.model} · ${s.updated}`}</span>
              </div>
              <span className="shrink-0 font-mono text-xs text-accent">{s.cost}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/app/scenarios"
        className="mt-auto flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        View all scenarios
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </Panel>
  )
}
