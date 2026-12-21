'use client'

import { profileStats } from '@/lib/workload'
import { formatInr } from '@/lib/costs'
import { useActiveWorkload } from '@/lib/workload/use-active-workload'

export function MetricCards() {
  const { ready, workload, error } = useActiveWorkload()
  if (!ready) return <p role="status">Loading workload…</p>
  if (error) return <p role="alert" className="text-destructive">{error}</p>
  if (!workload) return <p className="text-sm text-muted-foreground">Save and activate a workload to see its metrics.</p>
  const traffic = profileStats(workload.hourlyRequestsPerSecond)
  const metrics = [
    ['Peak demand', `${traffic.peak.toLocaleString('en-IN')} RPS`],
    ['Average demand', `${traffic.average.toLocaleString('en-IN', { maximumFractionDigits: 1 })} RPS`],
    ['Storage', `${workload.storageGb.toLocaleString('en-IN')} GB`],
    ['Monthly budget', workload.monthlyBudgetInr ? formatInr(workload.monthlyBudgetInr) : 'Unassigned'],
  ]
  return <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
    {metrics.map(([label, value]) => <li key={label} className="flex flex-col gap-3 rounded-2xl border border-border bg-card/70 p-5">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="font-heading text-2xl font-bold text-foreground">{value}</span>
      <span className="text-xs text-muted-foreground">{workload.name}</span>
    </li>)}
  </ul>
}
