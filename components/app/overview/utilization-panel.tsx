import { DEMO_SPEND, DEMO_UTILIZATION } from '@/lib/app/demo-data'
import { DemoBadge, Panel } from '../page-header'

export function UtilizationPanel() {
  const peak = Math.max(...DEMO_UTILIZATION)
  return (
    <Panel className="flex flex-col gap-8 p-6 lg:col-span-2">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-heading text-lg font-semibold text-foreground">Infrastructure intelligence overview</h2>
          <p className="text-sm text-muted-foreground">CPU utilization over the last 14 days, and spend by category.</p>
        </div>
        <DemoBadge />
      </div>

      <div className="grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <figure className="flex flex-col gap-3">
          <figcaption className="flex items-baseline justify-between text-xs text-muted-foreground">
            <span>Daily avg. CPU utilization</span>
            <span className="font-mono text-accent">{`peak ${peak}%`}</span>
          </figcaption>
          <div className="relative flex h-44 items-end gap-1.5">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="h-px w-full bg-border" />
              ))}
            </div>
            {DEMO_UTILIZATION.map((v, i) => (
              <div key={i} className="relative flex h-full flex-1 items-end">
                <span
                  className={`w-full rounded-t-sm ${
                    v === peak ? 'bg-gradient-to-t from-primary to-accent' : 'bg-gradient-to-t from-primary/40 to-primary/80'
                  }`}
                  style={{ height: `${(v / 60) * 100}%` }}
                  title={`Day ${i + 1}: ${v}%`}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between font-mono text-[11px] text-muted-foreground">
            <span>14 days ago</span>
            <span>Today</span>
          </div>
          <p className="sr-only">{`Daily utilization values: ${DEMO_UTILIZATION.join('%, ')}%.`}</p>
        </figure>

        <div className="flex flex-col gap-4">
          <span className="text-xs text-muted-foreground">Spend by category</span>
          <ul className="flex flex-col gap-4">
            {DEMO_SPEND.map((s, i) => (
              <li key={s.category} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-sm">
                  <span className="text-foreground/85">{s.category}</span>
                  <span className="font-mono text-muted-foreground">{`${s.share}%`}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface/70">
                  <span
                    className={`block h-full rounded-full ${i === 0 ? 'bg-gradient-to-r from-primary to-accent' : 'bg-primary/60'}`}
                    style={{ width: `${s.share}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  )
}
