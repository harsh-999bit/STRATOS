'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Plus } from 'lucide-react'
import { PageHeader, primaryButton, secondaryButton } from '@/components/app/page-header'
import { TrafficProfile } from './traffic-profile'
import { WorkloadForm } from './workload-form'
import { WorkloadLibrary } from './workload-library'
import { ConnectedWorkloadReview } from './connected-workload-review'
import { clearStagedDraft, readStagedDraft } from '@/lib/connections/draft-handoff'
import type { ConnectedWorkloadDraft } from '@/lib/connections/workload-draft'
import type { SavedWorkload } from '@/lib/workload/types'
import {
  WORKLOAD_FIELD_ORDER,
  WorkloadPersistenceError,
  WorkloadValidationError,
  createDefaultWorkload,
  getWorkloadRepository,
  isTrafficPattern,
  sameWorkloadDraft,
  scaleTemplate,
  subscribeWorkloadChanges,
  toFormValues,
  workloadFieldId,
  type TrafficPattern,
  type WorkloadField,
  type WorkloadFieldErrors,
  type WorkloadFormValues,
} from '@/lib/workload'

type Notice = { tone: 'success' | 'error'; text: string } | null
type PendingAction = { type: 'load'; id: string } | { type: 'reset' } | null

export function WorkloadBuilder({ description }: { description: string }) {
  const initial = createDefaultWorkload()
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState<WorkloadFormValues>(initial)
  const [baseline, setBaseline] = useState<WorkloadFormValues>(initial)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editorKey, setEditorKey] = useState('new')
  const [workloads, setWorkloads] = useState<Awaited<ReturnType<ReturnType<typeof getWorkloadRepository>['list']>>>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [errors, setErrors] = useState<WorkloadFieldErrors>({})
  const [notice, setNotice] = useState<Notice>(null)
  const [pending, setPending] = useState<PendingAction>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [connectedDraft, setConnectedDraft] = useState<ConnectedWorkloadDraft | null>(null)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('connected') !== '1') return
    let cancelled = false
    queueMicrotask(() => {
      if (cancelled) return
      const staged = readStagedDraft()
      if (staged.ok) setConnectedDraft(staged.draft)
      else setNotice({ tone: 'error', text: staged.errors.join(' ') })
    })
    return () => { cancelled = true }
  }, [])

  const refreshLibrary = useCallback(async () => {
    const repository = getWorkloadRepository()
    const [items, active] = await Promise.all([repository.list(), repository.getActive()])
    setWorkloads(items)
    setActiveId(active?.id ?? null)
    return { items, active }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function hydrate() {
      try {
        const { active } = await refreshLibrary()
        if (cancelled) return
        if (active) {
          const next = toFormValues(active)
          setForm(next)
          setBaseline(next)
          setEditingId(active.id)
          setEditorKey(`${active.id}:${active.updatedAt}`)
        }
      } catch (caught) {
        if (cancelled) return
        setNotice({
          tone: 'error',
          text: caught instanceof WorkloadPersistenceError ? caught.message : 'Could not load saved workloads.',
        })
      } finally {
        if (!cancelled) setReady(true)
      }
    }
    void hydrate()
    const unsubscribe = subscribeWorkloadChanges(() => {
      void refreshLibrary().catch(() => {
        setNotice({ tone: 'error', text: 'Saved workloads could not be refreshed.' })
      })
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [refreshLibrary])

  const dirty = !sameWorkloadDraft(form, baseline)
  const activeWorkload = workloads.find((workload) => workload.id === activeId) ?? null

  function clearFieldError(field: WorkloadField) {
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function updateField<K extends WorkloadField>(key: K, value: WorkloadFormValues[K]) {
    setForm((current) => {
      if (key === 'averageRequestsPerSecond' && isTrafficPattern(current.trafficPattern)) {
        const nextAverage = value as number
        if (Number.isFinite(nextAverage) && nextAverage > 0) {
          return {
            ...current,
            averageRequestsPerSecond: nextAverage,
            hourlyRequestsPerSecond: scaleTemplate(current.trafficPattern, nextAverage),
          }
        }
      }
      return { ...current, [key]: value }
    })
    clearFieldError(key)
    if (key === 'averageRequestsPerSecond') clearFieldError('hourlyRequestsPerSecond')
  }

  function applyPattern(pattern: TrafficPattern) {
    if (!Number.isFinite(form.averageRequestsPerSecond) || form.averageRequestsPerSecond <= 0) {
      setErrors((current) => ({
        ...current,
        averageRequestsPerSecond: 'Enter a positive average request rate before choosing a template.',
      }))
      document.getElementById(workloadFieldId('averageRequestsPerSecond'))?.focus()
      return
    }
    setForm((current) => ({
      ...current,
      trafficPattern: pattern,
      hourlyRequestsPerSecond: scaleTemplate(pattern, current.averageRequestsPerSecond),
    }))
    clearFieldError('trafficPattern')
    clearFieldError('hourlyRequestsPerSecond')
  }

  function setHour(index: number, value: number) {
    setForm((current) => {
      const hourlyRequestsPerSecond = current.hourlyRequestsPerSecond.slice()
      hourlyRequestsPerSecond[index] = value
      return { ...current, trafficPattern: 'custom', hourlyRequestsPerSecond }
    })
    clearFieldError('hourlyRequestsPerSecond')
    clearFieldError('trafficPattern')
  }

  function applyDraft(next: WorkloadFormValues, id: string | null, key: string) {
    setForm(next)
    setBaseline(next)
    setEditingId(id)
    setEditorKey(key)
    setErrors({})
    setPending(null)
  }

  function closeConnectedReview() {
    try { clearStagedDraft() } catch { /* The review can still close if storage is unavailable. */ }
    window.history.replaceState(null, '', '/app/workload')
    setConnectedDraft(null)
  }

  function connectedSaved(saved: SavedWorkload) {
    closeConnectedReview()
    applyDraft(toFormValues(saved), saved.id, `${saved.id}:${saved.updatedAt}`)
    setNotice({ tone: 'success', text: `Saved “${saved.name}” as a new workload. Activate it in the workload library when ready.` })
    void refreshLibrary().catch(() => setNotice({ tone: 'error', text: 'The workload was saved, but the library could not be refreshed.' }))
  }

  function loadWorkload(id: string) {
    const workload = workloads.find((item) => item.id === id)
    if (!workload) {
      setNotice({ tone: 'error', text: 'That workload is no longer saved in this browser.' })
      void refreshLibrary()
      return
    }
    applyDraft(toFormValues(workload), workload.id, `${workload.id}:${workload.updatedAt}`)
    setNotice(null)
  }

  function requestLoad(id: string) {
    if (dirty) {
      setPending({ type: 'load', id })
      return
    }
    loadWorkload(id)
  }

  function requestReset() {
    if (!dirty && editingId === null) return
    if (dirty) {
      setPending({ type: 'reset' })
      return
    }
    applyDraft(createDefaultWorkload(), null, `new-${crypto.randomUUID()}`)
    setNotice(null)
  }

  function confirmPending() {
    if (!pending) return
    if (pending.type === 'load') loadWorkload(pending.id)
    else applyDraft(createDefaultWorkload(), null, `new-${crypto.randomUUID()}`)
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setNotice(null)
    setBusy(true)
    try {
      const saved = await getWorkloadRepository().save(form, editingId ?? undefined)
      applyDraft(toFormValues(saved), saved.id, `${saved.id}:${saved.updatedAt}`)
      await refreshLibrary()
      setNotice({
        tone: 'success',
        text: `Saved “${saved.name}” and set it as the active workload.`,
      })
    } catch (caught) {
      if (caught instanceof WorkloadValidationError) {
        setErrors(caught.errors)
        focusFirstError(caught.errors)
        setNotice({ tone: 'error', text: 'Fix the highlighted fields before saving.' })
      } else if (caught instanceof WorkloadPersistenceError) {
        setNotice({ tone: 'error', text: caught.message })
        void refreshLibrary()
      } else {
        setNotice({ tone: 'error', text: 'Could not save the workload.' })
      }
    } finally {
      setBusy(false)
    }
  }

  async function setActive(id: string) {
    setNotice(null)
    setBusy(true)
    try {
      const active = await getWorkloadRepository().setActive(id)
      await refreshLibrary()
      setNotice({ tone: 'success', text: `“${active.name}” is now the active workload.` })
    } catch (caught) {
      setNotice({
        tone: 'error',
        text: caught instanceof WorkloadPersistenceError ? caught.message : 'Could not change the active workload.',
      })
      void refreshLibrary()
    } finally {
      setBusy(false)
    }
  }

  async function confirmDelete(id: string) {
    const name = workloads.find((workload) => workload.id === id)?.name ?? 'Workload'
    setBusy(true)
    setNotice(null)
    try {
      await getWorkloadRepository().delete(id)
      if (editingId === id) applyDraft(createDefaultWorkload(), null, `new-${crypto.randomUUID()}`)
      setConfirmDeleteId(null)
      await refreshLibrary()
      setNotice({ tone: 'success', text: `Deleted “${name}”.` })
    } catch (caught) {
      setNotice({
        tone: 'error',
        text: caught instanceof WorkloadPersistenceError ? caught.message : 'Could not delete the workload.',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        crumb="Workload Intelligence"
        eyebrow={
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Understand</p>
        }
        title="Workload Intelligence"
        description={description}
        actions={
          <Link href="/app" className={secondaryButton}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Overview
          </Link>
        }
      />

      <p className="text-sm text-muted-foreground" role="status">
        {activeWorkload
          ? `Active workload: ${activeWorkload.name}. Later modules use this profile.`
          : 'No active workload. Save a profile, or mark a saved one active, before moving on to recommendations.'}
      </p>

      {notice ? (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={`flex items-start justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
            notice.tone === 'error'
              ? 'border-destructive/40 bg-destructive/10 text-foreground'
              : 'border-accent/40 bg-primary/10 text-foreground'
          }`}
        >
          <p>{notice.text}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="shrink-0 text-xs text-muted-foreground transition hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {pending ? (
        <div role="alert" className="flex flex-col gap-3 rounded-xl border border-accent/30 bg-card/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-foreground">
            {pending.type === 'reset'
              ? 'Discard unsaved edits and start a new workload?'
              : 'Discard unsaved edits and open the selected workload?'}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={confirmPending} className={primaryButton}>
              Discard changes
            </button>
            <button type="button" onClick={() => setPending(null)} className={secondaryButton}>
              Keep editing
            </button>
          </div>
        </div>
      ) : null}

      {!ready ? (
        <p className="text-sm text-muted-foreground">Loading saved workloads…</p>
      ) : connectedDraft ? (
        <ConnectedWorkloadReview draft={connectedDraft} onSaved={connectedSaved} onCancel={closeConnectedReview} />
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <form id="workload-form" className="flex flex-col gap-6" onSubmit={(event) => void save(event)} noValidate>
            <div key={editorKey} className="flex flex-col gap-6">
              <WorkloadForm value={form} errors={errors} onChange={updateField} />
              <TrafficProfile
                pattern={form.trafficPattern}
                declaredAverage={form.averageRequestsPerSecond}
                hours={form.hourlyRequestsPerSecond}
                patternError={errors.trafficPattern}
                hoursError={errors.hourlyRequestsPerSecond}
                onPattern={applyPattern}
                onHourChange={setHour}
              />
            </div>

            <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/90 p-3 backdrop-blur-xl">
              <button type="submit" disabled={busy} className={`${primaryButton} disabled:pointer-events-none disabled:opacity-50`}>
                {editingId ? 'Update workload' : 'Save workload'}
              </button>
              <button
                type="button"
                onClick={requestReset}
                className={`${secondaryButton} disabled:opacity-50`}
              >
                <Plus className="size-4" aria-hidden="true" />
                New workload
              </button>
              <span className="text-xs text-muted-foreground">
                {dirty ? 'Unsaved changes' : editingId ? 'Saved in this browser' : 'Not saved yet'}
              </span>
            </div>
          </form>

          <WorkloadLibrary
            workloads={workloads}
            activeId={activeId}
            editingId={editingId}
            confirmDeleteId={confirmDeleteId}
            busy={busy}
            onEdit={requestLoad}
            onSetActive={(id) => void setActive(id)}
            onAskDelete={setConfirmDeleteId}
            onCancelDelete={() => setConfirmDeleteId(null)}
            onConfirmDelete={(id) => void confirmDelete(id)}
          />
        </div>
      )}
    </div>
  )
}

function focusFirstError(fieldErrors: WorkloadFieldErrors) {
  const field = WORKLOAD_FIELD_ORDER.find((item) => fieldErrors[item])
  if (!field) return
  const element = document.getElementById(workloadFieldId(field))
  element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  element?.focus()
}
