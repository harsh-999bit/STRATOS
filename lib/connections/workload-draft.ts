import { aggregateHourly } from './aggregation'
import { isApplicationId } from './metric-mapping'
import type { HourlyMetric } from './types'
import type { WorkloadField } from '../workload/types'

export type ConnectedWorkloadDraft = {
  applicationId: string
  dayStart: string
  hours: (HourlyMetric | null)[]
  hourlyRequestsPerSecond: (number | null)[]
  averageRequestsPerSecond: number | null
  averageProcessingMs: number | null
  missingFields: WorkloadField[]
  warnings: string[]
}

const MANUAL_FIELDS: WorkloadField[] = [
  'name', 'category', 'description', 'dailyActiveUsers', 'peakConcurrentUsers', 'trafficPattern',
  'cpuCores', 'ramGb', 'storageGb', 'monthlyOutboundGb', 'availability',
  'dataSensitivity', 'osControl', 'campusDataResidency', 'monthlyBudgetInr',
]

/**
 * Prepare a review-only draft for one UTC day. Unknown measurements remain
 * unknown. This function never saves or activates a workload.
 */
export function createConnectedWorkloadDraft(applicationId: string, dayStart: string, windows: unknown):
  | { ok: true; draft: ConnectedWorkloadDraft }
  | { ok: false; errors: string[] } {
  if (!isApplicationId(applicationId) || !/^\d{4}-\d\d-\d\dT00:00:00\.000Z$/.test(dayStart))
    return { ok: false, errors: ['Provide an application ID and a UTC midnight timestamp.'] }
  const start = Date.parse(dayStart)
  if (!Number.isFinite(start) || new Date(start).toISOString() !== dayStart)
    return { ok: false, errors: ['Provide a valid UTC day.'] }
  const result = aggregateHourly(windows)
  if (!result.ok) return result
  if (result.hours.some((hour) => hour.applicationId !== applicationId.toLowerCase()))
    return { ok: false, errors: ['Metric windows must belong to the selected application.'] }
  const byStart = new Map(result.hours.map((hour) => [hour.hourStart, hour]))
  const hours = Array.from({ length: 24 }, (_, index) =>
    byStart.get(new Date(start + index * 3_600_000).toISOString()) ?? null)
  const completeTraffic = hours.every((hour) => hour !== null && hour.coverageRatio === 1 && hour.requestsPerSecond !== null)
  const completeLatency = completeTraffic && hours.every((hour) => hour !== null && hour.durationCount !== null && hour.durationSumSeconds !== null)
  const totalRequests = completeTraffic ? hours.reduce((sum, hour) => sum + (hour?.requestCount ?? 0), 0) : null
  const durationCount = completeLatency ? hours.reduce((sum, hour) => sum + (hour?.durationCount ?? 0), 0) : null
  const durationSum = completeLatency ? hours.reduce((sum, hour) => sum + (hour?.durationSumSeconds ?? 0), 0) : null
  const averageProcessingMs = durationCount && durationSum !== null ? durationSum / durationCount * 1000 : null
  if ((totalRequests !== null && !Number.isSafeInteger(totalRequests)) ||
    (durationCount !== null && !Number.isSafeInteger(durationCount)) ||
    (averageProcessingMs !== null && !Number.isFinite(averageProcessingMs)))
    return { ok: false, errors: ['Daily metrics exceed the supported numeric range.'] }
  const hourlyRequestsPerSecond = hours.map((hour) => hour?.requestsPerSecond ?? null)
  const missingFields = [...MANUAL_FIELDS]
  if (!completeTraffic) missingFields.push('averageRequestsPerSecond', 'hourlyRequestsPerSecond')
  if (averageProcessingMs === null) missingFields.push('averageProcessingMs')
  const warnings = ['Review all business and infrastructure requirements before accepting this draft.']
  if (!completeTraffic) warnings.push('The UTC day has incomplete traffic coverage. Hourly rates may describe partial observations.')
  if (averageProcessingMs !== null && !Number.isInteger(averageProcessingMs))
    warnings.push('Measured latency has fractional milliseconds. Choose a whole-millisecond value during review.')
  return {
    ok: true,
    draft: {
      applicationId: applicationId.toLowerCase(), dayStart, hours, hourlyRequestsPerSecond,
      averageRequestsPerSecond: totalRequests === null ? null : totalRequests / 86400,
      averageProcessingMs, missingFields, warnings,
    },
  }
}
