'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PageHeader, Panel, primaryButton, secondaryButton } from '@/components/app/page-header'
import { parseDraftImport, stageDraft } from '@/lib/connections/draft-handoff'
import type { ConnectedWorkloadDraft } from '@/lib/connections/workload-draft'
import type { DraftImport } from '@/lib/connections/draft-handoff'

export function ConnectionsWorkspace() {
  const router = useRouter()
  const [preview, setPreview] = useState<{ source: DraftImport; draft: ConnectedWorkloadDraft } | null>(null)
  const [message, setMessage] = useState('')

  async function importMetrics(file: File | undefined) {
    setPreview(null)
    setMessage('')
    if (!file) return
    if (file.size > 2_000_000) { setMessage('Choose a JSON export smaller than 2 MB.'); return }
    try {
      const result = parseDraftImport(JSON.parse(await file.text()))
      if (!result.ok) { setMessage(result.errors.join(' ')); return }
      setPreview({ source: result.source, draft: result.draft })
    } catch { setMessage('The metric export could not be read as JSON.') }
  }

  function openReview() {
    if (!preview) return
    try {
      stageDraft(preview.source)
      router.push('/app/workload?connected=1')
    } catch { setMessage('The draft could not be transferred to Workload Builder in this browser.') }
  }
  const hasCompleteHour = preview?.draft.hours.some((hour) => hour?.coverageRatio === 1 && hour.requestsPerSecond !== null) ?? false

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        crumb="Connections"
        title="Connected Applications"
        eyebrow={<p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Understand</p>}
        description="Prepare application metrics for workload intelligence. Live ingestion is not yet enabled."
        actions={<Link href="/app/workload" className={secondaryButton}>Open Workload Builder</Link>}
      />
      <Panel className="flex flex-col gap-4 p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-semibold">Applications</h2>
          <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">Registration unavailable</span>
        </div>
        <p className="text-sm text-muted-foreground">
          No application list is available in this phase. Registration and access to saved applications will be enabled in Phase 1B.
        </p>
        <form>
          <fieldset disabled className="flex max-w-md flex-col gap-3 opacity-65">
            <label className="flex flex-col gap-2 text-sm font-medium">
              Application name
              <input className="rounded-lg border border-border bg-background px-3 py-2" placeholder="Application name" />
            </label>
            <button type="button" className={secondaryButton}>Register application</button>
          </fieldset>
        </form>
      </Panel>
      <Panel className="flex flex-col gap-3 p-5 md:p-6">
        <h2 className="font-heading text-xl font-semibold">Review a metric export</h2>
        <p className="text-sm text-muted-foreground">
          Live ingestion is unavailable. You can review an existing normalized HTTP metric export locally in this tab. The JSON must contain applicationId, dayStart (UTC midnight), and windows.
        </p>
        <label className="flex flex-col gap-2 text-sm">
          Metric export JSON
          <input type="file" accept=".json,application/json" onChange={(event) => void importMetrics(event.target.files?.[0])}
            className="max-w-lg rounded-lg border border-border bg-background px-3 py-2" />
        </label>
        {message ? <p role="alert" className="text-sm text-destructive">{message}</p> : null}
        {preview ? <>
          <p className="text-sm">UTC day {preview.draft.dayStart.slice(0, 10)} · {preview.draft.hours.filter((hour) => hour?.coverageRatio === 1 && hour.requestsPerSecond !== null).length}/24 fully observed traffic hours</p>
          <p className="text-sm text-muted-foreground">
            Review required for {preview.draft.missingFields.filter((field) => field !== 'trafficPattern').map((field) =>
              field.replace(/([A-Z])/g, ' $1').toLowerCase()).join(', ')}.
          </p>
          {preview.draft.warnings.map((warning) => <p key={warning} className="text-sm text-accent">{warning}</p>)}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr><th className="p-2">UTC hour</th><th>RPS</th><th>Coverage</th><th>Latency (ms)</th><th>Error rate</th></tr></thead>
              <tbody>{preview.draft.hours.map((hour, index) => <tr key={index} className="border-t border-border">
                <td className="p-2">{String(index).padStart(2, '0')}:00</td>
                <td>{hour?.requestsPerSecond?.toFixed(2) ?? 'Unknown'}</td>
                <td>{hour?.coverageRatio == null ? 'Unknown' : (hour.coverageRatio * 100).toFixed(0) + '%'}</td>
                <td>{hour?.meanLatencyMs?.toFixed(2) ?? 'Unknown'}</td>
                <td>{hour?.errorRate == null ? 'Unknown' : (hour.errorRate * 100).toFixed(2) + '%'}</td>
              </tr>)}</tbody>
            </table>
          </div>
          {hasCompleteHour ? (
            <button type="button" className={primaryButton} onClick={openReview}>Open draft in Workload Builder</button>
          ) : <p role="status" className="text-sm text-accent">No complete traffic hours are available. A reliable draft cannot be started from this export.</p>}
        </> : null}
      </Panel>
      <Panel className="flex flex-col gap-3 p-5 md:p-6">
        <h2 className="font-heading text-xl font-semibold">Integration instructions</h2>
        <p className="text-sm text-muted-foreground">Coming soon. Live ingestion is disabled until the connection access and ingestion design is complete.</p>
      </Panel>
    </div>
  )
}
