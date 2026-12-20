import { createConnectedWorkloadDraft, type ConnectedWorkloadDraft } from './workload-draft'
import { mapMetricWindow } from './metric-mapping'

const KEY = 'stratos.connected-draft.v1'
export type DraftImport = { applicationId: string; dayStart: string; windows: unknown[] }

export function parseDraftImport(input: unknown):
  | { ok: true; source: DraftImport; draft: ConnectedWorkloadDraft }
  | { ok: false; errors: string[] } {
  if (typeof input !== 'object' || input === null || !('applicationId' in input) ||
    !('dayStart' in input) || !('windows' in input) || typeof input.applicationId !== 'string' ||
    typeof input.dayStart !== 'string' || !Array.isArray(input.windows))
    return { ok: false, errors: ['Provide applicationId, dayStart and a windows array.'] }
  const source = { applicationId: input.applicationId, dayStart: input.dayStart, windows: input.windows }
  const result = createConnectedWorkloadDraft(source.applicationId, source.dayStart, source.windows)
  if (!result.ok) return result
  const windows = source.windows.map(mapMetricWindow)
  if (windows.some((window) => !window.ok)) return { ok: false, errors: ['Invalid metric windows.'] }
  return { ...result, source: { ...source, windows: windows.flatMap((window) => window.ok ? [window.value] : []) } }
}

export function stageDraft(source: DraftImport): void {
  window.sessionStorage.setItem(KEY, JSON.stringify(source))
}

export function readStagedDraft() {
  try {
    const raw = window.sessionStorage.getItem(KEY)
    if (!raw) return { ok: false as const, errors: ['No draft is available in this tab.'] }
    return parseDraftImport(JSON.parse(raw))
  }
  catch { return { ok: false as const, errors: ['The draft could not be read.'] } }
}

export function clearStagedDraft(): void {
  window.sessionStorage.removeItem(KEY)
}
