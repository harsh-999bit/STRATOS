'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Panel, primaryButton } from '@/components/app/page-header'
import { DEFAULT_VM_PROFILE, VM_PROFILES, type VmProfileName } from '@/lib/simulator'
import type { Scenario, ScenarioCostSettings } from '@/lib/scenarios/types'
import type { ResourcePricing } from '@/lib/costs'
import type { SavedWorkload } from '@/lib/workload'

const unknownSettings: ScenarioCostSettings = {
  saasBillableUsers: null,
  resourceAssumptions: {
    saas: { storage: 'unknown', transfer: 'unknown' },
    onPrem: { storage: 'unknown', transfer: 'unknown' },
  },
}
const fieldClass = 'rounded-lg border border-border bg-background/60 px-3 py-2 text-sm text-foreground'

export function ScenarioSaveForm({ workload, costSettings, initialProfile = DEFAULT_VM_PROFILE, onSaved }: {
  workload: SavedWorkload
  costSettings?: ScenarioCostSettings
  initialProfile?: VmProfileName
  onSaved?: (scenario: Scenario) => void
}) {
  const [name, setName] = useState(workload.name)
  const [settings, setSettings] = useState<ScenarioCostSettings>(unknownSettings)
  const [users, setUsers] = useState('')
  const [profile, setProfile] = useState<VmProfileName>(initialProfile)
  const [includeSimulation, setIncludeSimulation] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState<Scenario | null>(null)

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSaved(null)
    if (!costSettings && users.trim() && (!/^\d+$/.test(users.trim()) || !Number.isSafeInteger(Number(users)))) {
      setError('Enter a whole, nonnegative subscription count or leave it blank.')
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/scenarios', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, workload, costSettings: costSettings ?? {
          ...settings, saasBillableUsers: users.trim() ? Number(users) : null,
        }, vmProfile: includeSimulation ? profile : null }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Could not save scenario.')
      setSaved(data as Scenario)
      onSaved?.(data as Scenario)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save scenario.')
    } finally { setBusy(false) }
  }

  return <Panel className="p-5 md:p-6">
    <form onSubmit={save} className="flex flex-col gap-4">
      <div>
        <h2 className="font-heading text-xl font-semibold">Save a scenario</h2>
        <p className="mt-1 text-sm text-muted-foreground">Save a snapshot of {workload.name} with its calculated recommendations, cost comparison and optional simulation.</p>
      </div>
      <label className="flex max-w-lg flex-col gap-1.5 text-sm">Scenario name
        <input className={fieldClass} required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      {!costSettings ? <details className="rounded-xl border border-border p-3">
        <summary className="cursor-pointer text-sm font-medium text-accent">Cost assumptions</summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">Monthly SaaS subscribers
            <input className={fieldClass} inputMode="numeric" placeholder="Unknown" value={users} onChange={(e) => setUsers(e.target.value)} />
          </label>
          {(['saas', 'onPrem'] as const).flatMap((model) => (['storage', 'transfer'] as const).map((resource) =>
            <label key={model + resource} className="flex flex-col gap-1 text-sm">
              {model === 'saas' ? 'SaaS' : 'On-premise'} {resource}
              <select className={fieldClass} value={settings.resourceAssumptions[model][resource]}
                onChange={(e) => setSettings((old) => ({ ...old, resourceAssumptions: {
                  ...old.resourceAssumptions, [model]: { ...old.resourceAssumptions[model], [resource]: e.target.value as ResourcePricing },
                } }))}>
                <option value="unknown">Unknown</option>
                <option value="rate-card">CloudWise rate</option>
                <option value="not-separately-billed">No separate charge</option>
              </select>
            </label>))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Unknown charges remain incomplete in the saved comparison.</p>
      </details> : <p className="text-sm text-muted-foreground">Uses the current Cost Intelligence assumptions.</p>}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={includeSimulation} onChange={(e) => setIncludeSimulation(e.target.checked)} />
        Include elasticity simulation
      </label>
      {includeSimulation ? <label className="flex max-w-xs flex-col gap-1.5 text-sm">Simulation VM profile
        <select className={fieldClass} value={profile} onChange={(e) => setProfile(e.target.value as VmProfileName)}>
          {VM_PROFILES.map((vm) => <option key={vm.name} value={vm.name}>{vm.name}</option>)}
        </select>
      </label> : null}
      <div><button className={primaryButton} disabled={busy} type="submit">{busy ? 'Saving…' : 'Save scenario'}</button></div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {saved ? <p role="status" className="text-sm text-accent">Scenario saved. <Link className="underline" href={`/scenario/${saved.id}`}>Open snapshot</Link></p> : null}
    </form>
  </Panel>
}
