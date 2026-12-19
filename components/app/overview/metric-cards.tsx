import { DEMO_METRICS } from '@/lib/app/demo-data'

function Sparkline({ values }: { values: number[] }) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const points = values
    .map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(1)},${(28 - ((v - min) / range) * 24).toFixed(1)}`)
    .join(' ')
  return (
    <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="h-8 w-full" aria-hidden="true">
      <polyline points={points} fill="none" stroke="#00D5FF" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export function MetricCards() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {DEMO_METRICS.map((m) => (
        <li key={m.label} className="flex flex-col gap-3 rounded-2xl border border-border bg-card/70 p-5 backdrop-blur-xl">
          <span className="text-sm text-muted-foreground">{m.label}</span>
          <span className="font-heading text-3xl font-bold tracking-tight text-foreground">{m.value}</span>
          <Sparkline values={m.trend} />
          <span className="text-xs text-muted-foreground">{m.detail}</span>
        </li>
      ))}
    </ul>
  )
}
