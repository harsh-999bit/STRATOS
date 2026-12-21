'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { ScenarioSummary } from '@/lib/scenarios/types'
import { Panel } from '../page-header'

export function RecentScenarios() {
  const [items, setItems] = useState<ScenarioSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch('/api/scenarios', { cache: 'no-store', signal: controller.signal })
        const data = await response.json()
        if (!response.ok) throw new Error(data.error ?? 'Could not load scenarios.')
        if (!controller.signal.aborted) setItems((data as ScenarioSummary[]).slice(0, 3))
      } catch (caught) {
        if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : 'Could not load scenarios.')
      } finally { if (!controller.signal.aborted) setLoading(false) }
    }
    void load()
    return () => controller.abort()
  }, [attempt])
  return <Panel className="flex flex-col gap-4 p-6">
    <h2 className="font-heading text-lg font-semibold">Recent scenarios</h2>
    {loading ? <p role="status" className="text-sm">Loading scenarios…</p> :
      error ? <div role="alert" className="text-sm text-destructive">{error}
        <button className="ml-2 underline" onClick={() => { setError(''); setLoading(true); setAttempt((n) => n + 1) }}>Retry</button>
      </div> : !items.length ? <p className="text-sm text-muted-foreground">No saved scenarios yet.</p> :
        <ul className="divide-y divide-border">{items.map((item) => <li key={item.id}>
          <Link className="flex flex-col gap-1 py-3 hover:text-accent" href={`/scenario/${item.id}`}>
            <span className="text-sm font-medium">{item.name}</span>
            <span className="text-xs text-muted-foreground">{item.workloadName} · {item.peakRps} peak RPS</span>
          </Link>
        </li>)}</ul>}
    <Link href="/app/scenarios" className="mt-auto flex items-center gap-2 text-sm text-accent">View all scenarios <ArrowRight className="size-4" /></Link>
  </Panel>
}
