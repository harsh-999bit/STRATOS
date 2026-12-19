'use client'

import { Trash2 } from 'lucide-react'
import { Panel } from '@/components/app/page-header'
import { cn } from '@/lib/utils'
import { TRAFFIC_PATTERN_DETAILS, type SavedWorkload } from '@/lib/workload'

export function WorkloadLibrary({
  workloads,
  activeId,
  editingId,
  confirmDeleteId,
  busy,
  onEdit,
  onSetActive,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  workloads: SavedWorkload[]
  activeId: string | null
  editingId: string | null
  confirmDeleteId: string | null
  busy: boolean
  onEdit: (id: string) => void
  onSetActive: (id: string) => void
  onAskDelete: (id: string) => void
  onCancelDelete: () => void
  onConfirmDelete: (id: string) => void
}) {
  return (
    <Panel className="flex flex-col gap-5 p-5 xl:sticky xl:top-24">
      <div className="flex flex-col gap-1">
        <h2 className="font-heading text-lg font-semibold text-foreground">Saved workloads</h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Stored in this browser. The active workload is what Recommendations, Costs, and the Simulator will read.
        </p>
      </div>

      {workloads.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-sm leading-relaxed text-muted-foreground">
          No saved workloads yet. Complete the profile and save it to keep it after a refresh.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {workloads.map((workload) => {
            const active = workload.id === activeId
            const editing = workload.id === editingId
            const confirming = workload.id === confirmDeleteId
            const patternLabel =
              workload.trafficPattern === 'custom' ? 'Custom profile' : TRAFFIC_PATTERN_DETAILS[workload.trafficPattern].label
            return (
              <li
                key={workload.id}
                className={cn(
                  'flex flex-col gap-3 rounded-xl border bg-[#020811]/35 p-4',
                  active ? 'border-accent/50 shadow-[0_0_32px_-18px_rgb(0_213_255/0.9)]' : 'border-border',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{workload.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {workload.category} · {patternLabel}
                    </p>
                  </div>
                  {active ? (
                    <span className="shrink-0 rounded-full border border-accent/40 bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-accent">
                      Active
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatInr(workload.monthlyBudgetInr)} / month
                  {editing ? ' · Editing' : ''}
                </p>
                <p className="text-[11px] text-muted-foreground">Updated {formatTimestamp(workload.updatedAt)}</p>

                {confirming ? (
                  <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3">
                    <p className="text-xs leading-relaxed text-foreground">
                      Delete “{workload.name}”? This removes it from this browser
                      {editing ? ', including unsaved edits' : ''}.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onConfirmDelete(workload.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/15 px-3 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive/25 disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Delete workload
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={onCancelDelete}
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface/60"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(workload.id)}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-accent/40 hover:bg-surface/60"
                    >
                      {editing ? 'Reload' : 'Edit'}
                    </button>
                    {active ? null : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onSetActive(workload.id)}
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-accent/40 hover:bg-surface/60 disabled:opacity-50"
                      >
                        Set active
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onAskDelete(workload.id)}
                      className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-destructive/40 hover:text-destructive"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        Clearing site data for this browser deletes these profiles. Nothing is sent to a server.
      </p>
    </Panel>
  )
}

function formatInr(value: number) {
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function formatTimestamp(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'at an unknown time'
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}
