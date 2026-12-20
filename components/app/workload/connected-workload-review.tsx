'use client'

import { useState } from 'react'
import { Panel, primaryButton, secondaryButton } from '@/components/app/page-header'
import {
  APPLICATION_CATEGORIES, AVAILABILITY_REQUIREMENTS, DATA_SENSITIVITY_LEVELS, OS_CONTROL_LEVELS,
  type WorkloadField, type WorkloadFieldErrors, type SavedWorkload,
} from '@/lib/workload/types'
import { getWorkloadRepository } from '@/lib/workload/repository'
import type { ConnectedWorkloadDraft } from '@/lib/connections/workload-draft'
import { acceptConnectedReview, connectedReviewValues, type ConnectedReviewValues } from '@/lib/connections/workload-review'

const numbers = [
  ['dailyActiveUsers', 'Daily active users'], ['peakConcurrentUsers', 'Peak concurrent users'],
  ['averageRequestsPerSecond', 'Average requests per second'], ['averageProcessingMs', 'Average processing time (ms)'],
  ['cpuCores', 'CPU cores'], ['ramGb', 'RAM (GB)'], ['storageGb', 'Storage (GB)'],
  ['monthlyOutboundGb', 'Monthly outbound transfer (GB)'], ['monthlyBudgetInr', 'Monthly budget (INR)'],
] as const
const selections = [
  ['category', 'Application category', APPLICATION_CATEGORIES],
  ['availability', 'Availability requirement', AVAILABILITY_REQUIREMENTS],
  ['dataSensitivity', 'Data sensitivity', DATA_SENSITIVITY_LEVELS],
  ['osControl', 'OS-level control', OS_CONTROL_LEVELS],
] as const
const control = 'rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground'

export function ConnectedWorkloadReview({ draft, onSaved, onCancel }: {
  draft: ConnectedWorkloadDraft
  onSaved: (workload: SavedWorkload) => void
  onCancel: () => void
}) {
  const [values, setValues] = useState(() => connectedReviewValues(draft))
  const [edited, setEdited] = useState<Set<WorkloadField>>(() => new Set())
  const [errors, setErrors] = useState<WorkloadFieldErrors>({})
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  function change<K extends WorkloadField>(field: K, value: ConnectedReviewValues[K]) {
    setValues((old) => ({ ...old, [field]: value }))
    setEdited((old) => new Set(old).add(field))
    setErrors((old) => { const next = { ...old }; delete next[field]; return next })
  }
  function origin(field: WorkloadField) {
    if (edited.has(field)) return 'Manually reviewed'
    if (field === 'averageRequestsPerSecond' && draft.averageRequestsPerSecond !== null) return 'Derived from full UTC day'
    if (field === 'averageProcessingMs' && values.averageProcessingMs !== null) return 'Derived from observed durations'
    if (field === 'trafficPattern') return 'Custom profile'
    return 'Manual input'
  }
  function error(field: WorkloadField) {
    return errors[field] ? <span className="text-xs text-destructive">{errors[field]}</span> : null
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setNotice('')
    try {
      const result = await acceptConnectedReview(values, getWorkloadRepository())
      if (!result.ok) {
        setErrors(result.errors)
        setNotice('Complete and correct the highlighted fields before saving.')
      } else onSaved(result.workload)
    } catch (caught) {
      setNotice(caught instanceof Error ? caught.message : 'Could not save the workload.')
    } finally { setBusy(false) }
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-6" noValidate>
      <Panel className="flex flex-col gap-3 p-5 md:p-6">
        <h2 className="font-heading text-xl font-semibold">Review connected workload</h2>
        <p className="text-sm text-muted-foreground">UTC day {draft.dayStart.slice(0, 10)}. Saving creates a new inactive workload. Activate it separately in the workload library.</p>
        {draft.warnings.map((warning) => <p key={warning} className="text-sm text-accent">{warning}</p>)}
        <p className="text-xs text-muted-foreground">Confirm that observed request duration represents the processing time required by the workload. Business and infrastructure fields require manual input.</p>
      </Panel>
      <Panel className="flex flex-col gap-5 p-5 md:p-6">
        <h2 className="font-heading text-xl font-semibold">Workload requirements</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {(['name', 'description'] as const).map((field) => (
            <label key={field} className="flex flex-col gap-1 text-sm">
              {field === 'name' ? 'Application name' : 'Description'}
              <span className="text-xs text-muted-foreground">{origin(field)}</span>
              <input className={control} value={values[field] ?? ''} onChange={(event) => change(field, event.target.value || null)} />
              {error(field)}
            </label>
          ))}
          {numbers.map(([field, label]) => (
            <label key={field} className="flex flex-col gap-1 text-sm">
              {label}
              <span className="text-xs text-muted-foreground">{origin(field)}</span>
              <input type="number" min="0" step="any" className={control} value={values[field] ?? ''}
                onChange={(event) => change(field, event.target.value === '' ? null : Number(event.target.value))} />
              {error(field)}
            </label>
          ))}
          {selections.map(([field, label, options]) => (
            <label key={field} className="flex flex-col gap-1 text-sm">
              {label}
              <select className={control} value={values[field] ?? ''}
                onChange={(event) => change(field, (event.target.value || null) as ConnectedReviewValues[typeof field])}>
                <option value="">Choose an option</option>
                {options.map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
              {error(field)}
            </label>
          ))}
          <label className="flex flex-col gap-1 text-sm">
            Campus data residency
            <select className={control} value={values.campusDataResidency === null ? '' : String(values.campusDataResidency)}
              onChange={(event) => change('campusDataResidency', event.target.value === '' ? null : event.target.value === 'true')}>
              <option value="">Choose an option</option><option value="true">Required</option><option value="false">Not required</option>
            </select>
            {error('campusDataResidency')}
          </label>
        </div>
      </Panel>
      <Panel className="flex flex-col gap-4 p-5 md:p-6">
        <h2 className="font-heading text-xl font-semibold">Custom hourly traffic · UTC</h2>
        <p className="text-sm text-muted-foreground">Complete hours are prefilled from observed RPS. Partial or missing hours need an explicit value. Review the daily average after edits. Workload Builder saves hourly rates to one decimal place.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {values.hourlyRequestsPerSecond.map((value, hour) => (
            <label key={hour} className="flex flex-col gap-1 text-sm">
              {String(hour).padStart(2, '0')}:00 RPS
              <span className="text-xs text-muted-foreground">
                {draft.hours[hour]?.coverageRatio == null ? 'Coverage unknown' : `${(draft.hours[hour]!.coverageRatio! * 100).toFixed(0)}% observed`}
                {draft.hours[hour]?.requestsPerSecond != null ? ` · ${draft.hours[hour]!.requestsPerSecond!.toFixed(2)} RPS` : ''}
              </span>
              <input type="number" min="0" step="any" className={control} value={value ?? ''}
                onChange={(event) => {
                  const hours = [...values.hourlyRequestsPerSecond]
                  hours[hour] = event.target.value === '' ? null : Number(event.target.value)
                  change('hourlyRequestsPerSecond', hours)
                  change('averageRequestsPerSecond', null)
                }} />
            </label>
          ))}
        </div>
        {error('hourlyRequestsPerSecond')}
        <button type="button" className={secondaryButton} disabled={values.hourlyRequestsPerSecond.some((value) => value === null)}
          onClick={() => change('averageRequestsPerSecond', values.hourlyRequestsPerSecond.reduce<number>((sum, value) => sum + (value ?? 0), 0) / 24)}>
          Use mean of reviewed hours
        </button>
      </Panel>
      {notice ? <p role="alert" className="text-sm text-destructive">{notice}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className={primaryButton}>Accept and save as new workload</button>
        <button type="button" disabled={busy} className={secondaryButton} onClick={onCancel}>Cancel review</button>
      </div>
    </form>
  )
}
