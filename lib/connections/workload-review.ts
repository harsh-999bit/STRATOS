import { WORKLOAD_FIELD_ORDER, type WorkloadField, type WorkloadFormValues } from '../workload/types'
import { validateWorkload, type WorkloadValidationResult } from '../workload/validation'
import type { WorkloadRepository } from '../workload/repository'
import type { ConnectedWorkloadDraft } from './workload-draft'

export type ConnectedReviewValues = {
  [K in keyof WorkloadFormValues]: K extends 'hourlyRequestsPerSecond'
    ? (number | null)[]
    : WorkloadFormValues[K] | null
}

/** Start with unknowns. Only complete hourly observations populate the editor. */
export function connectedReviewValues(draft: ConnectedWorkloadDraft): ConnectedReviewValues {
  const latency = draft.averageProcessingMs
  return {
    name: null, category: null, description: null,
    dailyActiveUsers: null, peakConcurrentUsers: null,
    averageRequestsPerSecond: draft.averageRequestsPerSecond,
    averageProcessingMs: latency !== null && Number.isInteger(latency) && latency >= 1 && latency <= 600_000 ? latency : null,
    trafficPattern: 'custom',
    hourlyRequestsPerSecond: draft.hours.map((hour) =>
      hour?.coverageRatio === 1 ? hour.requestsPerSecond : null),
    cpuCores: null, ramGb: null, storageGb: null, monthlyOutboundGb: null,
    availability: null, dataSensitivity: null, osControl: null,
    campusDataResidency: null, monthlyBudgetInr: null,
  }
}

/** Validate only after all missing inputs have been explicitly supplied. */
export function validateConnectedReview(values: ConnectedReviewValues): WorkloadValidationResult {
  const missing: Partial<Record<WorkloadField, string>> = {}
  for (const field of WORKLOAD_FIELD_ORDER) {
    const value = values[field]
    if (value === null || value === '' ||
      (field === 'hourlyRequestsPerSecond' && (!Array.isArray(value) || value.length !== 24 || value.some((hour) => hour === null)))) {
      missing[field] = 'Complete this field before accepting the draft.'
    }
  }
  if (Object.keys(missing).length) return { ok: false, errors: missing }
  return validateWorkload(values as WorkloadFormValues)
}

/** Explicit acceptance creates a separate, inactive workload. */
export async function acceptConnectedReview(values: ConnectedReviewValues, repository: WorkloadRepository) {
  const checked = validateConnectedReview(values)
  if (!checked.ok) return checked
  const workload = await repository.save(checked.value, undefined, { activate: false })
  return { ok: true as const, workload }
}
