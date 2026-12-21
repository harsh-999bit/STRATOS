'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { PageHeader, Panel, primaryButton, secondaryButton } from '@/components/app/page-header'
import { useActiveWorkload } from '@/lib/workload/use-active-workload'
import type { Scenario, ScenarioSummary } from '@/lib/scenarios/types'
import { ScenarioSaveForm } from './scenario-save-form'
import { ScenarioComparison } from './scenario-details'

export function ScenarioWorkspace() {
  const { ready, workload, error: workloadError } = useActiveWorkload()
  const [items, setItems] = useState<ScenarioSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [comparison, setComparison] = useState<[Scenario, Scenario] | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [shareUrl, setShareUrl] = useState('')

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch('/api/scenarios', { cache: 'no-store', signal })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Could not load scenarios.')
      if (!signal?.aborted) setItems(data as ScenarioSummary[])
    } catch (caught) { if (!signal?.aborted) setError(caught instanceof Error ? caught.message : 'Could not load scenarios.') }
    finally { if (!signal?.aborted) setLoading(false) }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    queueMicrotask(() => { if (!controller.signal.aborted) void load(controller.signal) })
    return () => controller.abort()
  }, [load])

  function toggle(id: string) {
    setComparison(null)
    setSelected((old) => old.includes(id) ? old.filter((item) => item !== id) : old.length < 2 ? [...old, id] : old)
  }
  async function remove(id: string) {
    setError('')
    try {
      const response = await fetch(`/api/scenarios/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error((await response.json()).error ?? 'Could not delete scenario.')
      setItems((old) => old.filter((item) => item.id !== id))
      setSelected((old) => old.filter((item) => item !== id))
      setComparison(null)
      setNotice('Scenario deleted.')
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not delete scenario.') }
    finally { setDeleting(null) }
  }
  async function share(id: string) {
    const url = new URL(`/scenario/${id}`, window.location.origin).href
    setShareUrl(url)
    try { await navigator.clipboard.writeText(url); setNotice('Share URL copied.') }
    catch { setNotice('Copy the share URL from the field below.') }
  }
  async function compare() {
    if (selected.length !== 2) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(`/api/scenarios/compare?left=${selected[0]}&right=${selected[1]}`, { cache: 'no-store' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Could not compare scenarios.')
      setComparison(data as [Scenario, Scenario])
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not compare scenarios.') }
    finally { setBusy(false) }
  }
  function onSaved(scenario: Scenario) {
    setNotice('Scenario saved.')
    setItems((old) => [scenario, ...old.filter((item) => item.id !== scenario.id)])
    setLoading(true)
    setError('')
    void load()
  }

  return <div className="flex flex-col gap-8">
    <PageHeader crumb="Saved Scenarios" title="Scenario library"
      eyebrow={<p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Manage</p>}
      description="Save workload intelligence snapshots, share read-only links and compare decisions side by side."
      actions={<Link href="/app/workload" className={secondaryButton}>Workload Builder</Link>} />
    {!ready ? <p role="status" className="text-sm text-muted-foreground">Loading active workload…</p> : null}
    {workloadError ? <p role="alert" className="text-destructive">{workloadError}</p> : null}
    {workload ? <ScenarioSaveForm key={workload.id} workload={workload} onSaved={onSaved} /> :
      ready && !workloadError ? <Panel className="flex flex-col items-start gap-3 p-5">
        <h2 className="font-heading text-lg font-semibold">Create a workload first</h2>
        <p className="text-sm text-muted-foreground">Activate a saved workload to create a scenario snapshot.</p>
        <Link href="/app/workload" className={primaryButton}>Open Workload Builder</Link>
      </Panel> : null}
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-xl font-semibold">Saved scenarios</h2>
        <button className={secondaryButton} onClick={() => void compare()} disabled={selected.length !== 2 || busy}>
          {busy ? 'Comparing…' : 'Compare selected'}
        </button>
      </div>
      <p className="text-sm text-muted-foreground">Select exactly two scenarios to compare. {selected.length}/2 selected.</p>
      {error ? <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">{error}
        <button className="underline" onClick={() => { setLoading(true); setError(''); void load() }}>Retry loading</button></div> : null}
      {notice ? <p role="status" className="text-sm text-accent">{notice}</p> : null}
      {shareUrl ? <label className="flex flex-col gap-1 text-sm">Share URL
        <input readOnly value={shareUrl} onFocus={(event) => event.target.select()}
          className="rounded-lg border border-border bg-background/60 px-3 py-2" />
      </label> : null}
      {loading ? <p role="status" className="text-sm text-muted-foreground">Loading scenarios…</p> : null}
      {!loading && !error && !items.length ? <Panel className="flex flex-col items-start gap-3 p-5">
        <h3 className="font-heading text-lg font-semibold">No saved scenarios</h3>
        <p className="text-sm text-muted-foreground">Save the active workload above, or create one in Workload Builder.</p>
        <Link href="/app/workload" className={primaryButton}>Open Workload Builder</Link>
      </Panel> : null}
      {items.map((item) => <Panel key={item.id} className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-heading text-lg font-semibold">{item.name}</h3>
            <p className="text-xs text-muted-foreground">Created {new Date(item.createdAt).toLocaleString()}</p>
            <p className="mt-2 text-sm text-muted-foreground">{item.workloadName} · {item.peakRps} peak RPS · {item.serviceModels.join(', ') || 'No compatible service model'}</p>
            <p className="text-sm text-muted-foreground">{item.deploymentModels.join(', ') || 'No compatible deployment model'}</p>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={selected.includes(item.id)} disabled={busy || (selected.length === 2 && !selected.includes(item.id))}
              onChange={() => toggle(item.id)} /> Compare
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href={`/scenario/${item.id}`} className={secondaryButton}>Open</Link>
          <button className={secondaryButton} onClick={() => void share(item.id)}>Copy share URL</button>
          {deleting === item.id ? <>
            <button className={secondaryButton} onClick={() => void remove(item.id)}>Confirm delete</button>
            <button className={secondaryButton} onClick={() => setDeleting(null)}>Cancel</button>
          </> : <button className={secondaryButton} onClick={() => setDeleting(item.id)}>Delete</button>}
        </div>
      </Panel>)}
    </section>
    {comparison ? <section className="flex flex-col gap-4">
      <h2 className="font-heading text-xl font-semibold">Scenario comparison</h2>
      <p className="text-sm text-muted-foreground">Differing values are highlighted in cyan.</p>
      <ScenarioComparison left={comparison[0]} right={comparison[1]} />
    </section> : null}
  </div>
}
