'use client'

import { useActiveWorkload } from '@/lib/workload/use-active-workload'
import { profileStats, formatRps } from '@/lib/workload'
import { Panel } from '../page-header'

export function UtilizationPanel() {
  const { ready, workload, error } = useActiveWorkload()
  const hours = workload?.hourlyRequestsPerSecond ?? []
  const peak = profileStats(hours).peak
  return <Panel className="flex flex-col gap-5 p-6 lg:col-span-2">
    <h2 className="font-heading text-lg font-semibold">Workload traffic</h2>
    {!ready ? <p role="status">Loading workload…</p> : error ? <p role="alert">{error}</p> :
      !workload ? <p className="text-sm text-muted-foreground">Activate a workload to view its hourly traffic profile.</p> : <>
        <p className="text-sm text-muted-foreground">{workload.name} · Peak {formatRps(peak)} RPS</p>
        <div className="flex h-40 items-end gap-1" role="img" aria-label={`Hourly requests per second: ${hours.join(', ')}`}>
          {hours.map((value, index) => <span key={index} title={`${index}:00 · ${formatRps(value)} RPS`}
            className="flex-1 rounded-t-sm bg-primary/80" style={{ height: `${peak ? value / peak * 100 : 0}%` }} />)}
        </div>
        <div className="flex justify-between text-xs text-muted-foreground"><span>00:00</span><span>23:00</span></div>
      </>}
  </Panel>
}
