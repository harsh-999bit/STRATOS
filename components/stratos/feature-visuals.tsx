import { cn } from '@/lib/utils'

function VisualFrame({ title, tag, children }: { title: string; tag: string; children: React.ReactNode }) {
  return (
    <div className="glass flex flex-col gap-4 rounded-3xl p-4 sm:gap-5 sm:p-5 md:gap-6 md:p-7">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_2px_rgb(0_213_255/0.7)]" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">{title}</p>
        </div>
        <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          {tag}
        </span>
      </div>
      {children}
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border bg-card/50 px-4 py-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-heading text-base font-semibold text-foreground md:text-lg">{value}</span>
    </div>
  )
}

const TRAFFIC = [22, 18, 15, 14, 16, 24, 38, 56, 70, 78, 82, 86, 90, 88, 84, 80, 78, 82, 92, 100, 88, 66, 46, 30]

export function WorkloadVisual() {
  return (
    <VisualFrame title="Workload profile · checkout-api" tag="Illustrative">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-muted-foreground">Traffic pattern · 24h</span>
          <span className="font-mono text-xs text-accent">peak 19:00</span>
        </div>
        <div className="flex h-24 items-end gap-1 sm:h-28 md:h-36" aria-hidden="true">
          {TRAFFIC.map((v, i) => (
            <span
              key={i}
              data-bar
              className={cn(
                'flex-1 origin-bottom rounded-t-sm bg-gradient-to-t from-primary/50 to-accent/80',
                v === 100 && 'from-primary to-accent shadow-[0_0_16px_rgb(0_213_255/0.5)]',
              )}
              style={{ height: `${v}%` }}
            />
          ))}
        </div>
        <div className="flex justify-between font-mono text-[11px] text-muted-foreground">
          <span>00:00</span>
          <span>12:00</span>
          <span>23:00</span>
        </div>
      </div>
      <div className="hidden grid-cols-2 gap-3 sm:grid">
        <Metric label="Peak demand" value="12k req/s" />
        <Metric label="Storage" value="2.4 TB" />
        <Metric label="p95 latency target" value="120 ms" />
        <Metric label="Read / write" value="80 / 20" />
      </div>
    </VisualFrame>
  )
}

const MODELS = [
  { name: 'IaaS', detail: 'Full control of compute and network', fit: 62 },
  { name: 'PaaS', detail: 'Managed runtime, autoscaling built in', fit: 91, best: true },
  { name: 'SaaS', detail: 'Fully managed, limited customization', fit: 34 },
]

const DEPLOYMENTS = ['Public cloud', 'Hybrid', 'Multi-cloud']

export function InfrastructureVisual() {
  return (
    <VisualFrame title="Service model fit" tag="Illustrative">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {MODELS.map((m) => (
          <div
            key={m.name}
            className={cn(
              'flex flex-col gap-2 rounded-2xl border p-3 sm:gap-3 sm:p-4',
              m.best ? 'border-accent/50 bg-primary/10 shadow-[0_0_32px_-8px_rgb(0_213_255/0.45)]' : 'border-border bg-card/50',
            )}
          >
            <div className="flex items-center justify-between">
              <span className="font-heading text-base font-semibold text-foreground sm:text-lg">{m.name}</span>
              {m.best ? (
                <span className="hidden rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-medium text-accent sm:inline">Best fit</span>
              ) : null}
            </div>
            <p className="hidden text-xs leading-relaxed text-muted-foreground sm:block">{m.detail}</p>
            <div className="flex flex-col gap-1.5">
              <div className="h-1.5 overflow-hidden rounded-full bg-surface">
                <span
                  data-fill
                  className={cn('block h-full origin-left rounded-full', m.best ? 'bg-accent' : 'bg-primary/70')}
                  style={{ width: `${m.fit}%` }}
                />
              </div>
              <span className="font-mono text-[11px] text-muted-foreground">{`fit ${m.fit}%`}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2.5">
        <span className="text-xs text-muted-foreground">Deployment model</span>
        <div className="flex flex-wrap gap-2">
          {DEPLOYMENTS.map((d, i) => (
            <span
              key={d}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-sm',
                i === 2 ? 'border-accent/50 bg-accent/10 text-foreground' : 'border-border text-muted-foreground',
              )}
            >
              {d}
            </span>
          ))}
          <span className="rounded-full border border-border px-3.5 py-1.5 font-mono text-xs leading-5 text-muted-foreground">
            2 regions
          </span>
        </div>
      </div>
    </VisualFrame>
  )
}

const PROVIDERS = [
  { name: 'Provider A', cost: 6240 },
  { name: 'Provider B', cost: 4820, best: true },
  { name: 'Provider C', cost: 5590 },
]
const MAX_COST = 6240

export function CostVisual() {
  return (
    <VisualFrame title="Monthly estimate · equivalent config" tag="Illustrative">
      <div className="flex flex-col gap-4">
        {PROVIDERS.map((p) => (
          <div key={p.name} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between text-sm">
              <span className={p.best ? 'text-foreground' : 'text-muted-foreground'}>{p.name}</span>
              <span className={cn('font-mono', p.best ? 'text-accent' : 'text-foreground/80')}>
                {`$${p.cost.toLocaleString('en-US')}/mo`}
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-surface/70">
              <span
                data-fill
                className={cn(
                  'block h-full origin-left rounded-full',
                  p.best ? 'bg-gradient-to-r from-primary to-accent shadow-[0_0_16px_rgb(0_213_255/0.5)]' : 'bg-primary/55',
                )}
                style={{ width: `${(p.cost / MAX_COST) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden grid-cols-2 gap-3 sm:grid">
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-card/50 px-4 py-3">
          <span className="text-xs text-muted-foreground">Avg. CPU utilization</span>
          <div className="flex items-center gap-3">
            <span className="font-heading text-lg font-semibold text-foreground">38%</span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
              <span data-fill className="block h-full w-[38%] origin-left rounded-full bg-primary" />
            </div>
          </div>
        </div>
        <Metric label="Reduction opportunity" value="−23%" />
      </div>
    </VisualFrame>
  )
}

const HOURLY = [18, 14, 12, 11, 13, 20, 34, 52, 66, 74, 78, 82, 86, 84, 80, 76, 74, 80, 90, 98, 86, 62, 42, 26]
const PER_INSTANCE = 12
const CHART_W = 480
const CHART_H = 160

function toPoints(values: number[]) {
  return values.map((v, i) => [
    (i / (values.length - 1)) * CHART_W,
    CHART_H - (v / 110) * CHART_H,
  ])
}

const trafficPoints = toPoints(HOURLY)
const trafficPath = trafficPoints.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
const trafficArea = `${trafficPath} L${CHART_W},${CHART_H} L0,${CHART_H} Z`
const capacity = HOURLY.map((v) => Math.ceil(v / PER_INSTANCE) * PER_INSTANCE)
const capacityPath = toPoints(capacity)
  .map(([x, y], i) => (i === 0 ? `M${x.toFixed(1)},${y.toFixed(1)}` : `H${x.toFixed(1)} V${y.toFixed(1)}`))
  .join(' ')
const instances = HOURLY.map((v) => Math.ceil(v / PER_INSTANCE))
const peakInstances = Math.max(...instances)
const minInstances = Math.min(...instances)
const efficiency = Math.round((HOURLY.reduce((a, b) => a + b, 0) / capacity.reduce((a, b) => a + b, 0)) * 100)

export function ElasticityVisual() {
  return (
    <VisualFrame title="24-hour scaling simulation" tag="Simulated">
      <div className="flex flex-col gap-2">
        <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} className="h-28 w-full overflow-visible sm:h-32 md:h-40" aria-hidden="true">
          <defs>
            <linearGradient id="elasticity-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00D5FF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#008CFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1="0" x2={CHART_W} y1={CHART_H * f} y2={CHART_H * f} stroke="#EAF4FF" strokeOpacity="0.07" />
          ))}
          <path data-area d={trafficArea} fill="url(#elasticity-area)" />
          <path
            data-line
            d={capacityPath}
            fill="none"
            stroke="#008CFF"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            strokeOpacity="0.9"
          />
          <path data-line d={trafficPath} fill="none" stroke="#00D5FF" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
        <div className="flex items-center justify-between font-mono text-[11px] text-muted-foreground">
          <span>00:00</span>
          <div className="hidden items-center gap-4 sm:flex">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-accent" aria-hidden="true" />
              traffic
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t border-dashed border-primary" aria-hidden="true" />
              capacity
            </span>
          </div>
          <span>23:00</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs text-muted-foreground">Instances at peak</span>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: peakInstances + 2 }).map((_, i) => (
            <span
              key={i}
              data-instance
              className={cn(
                'h-6 flex-1 rounded-md border',
                i < peakInstances ? 'border-accent/40 bg-primary/40' : 'border-border bg-card/40',
              )}
            />
          ))}
        </div>
      </div>

      <div className="hidden grid-cols-3 gap-3 sm:grid">
        <Metric label="Min" value={`${minInstances} inst.`} />
        <Metric label="Peak" value={`${peakInstances} inst.`} />
        <Metric label="Efficiency" value={`${efficiency}%`} />
      </div>
    </VisualFrame>
  )
}
