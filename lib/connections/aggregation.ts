import { mapMetricWindow } from './metric-mapping'
import type { HourlyMetric, MetricWindow } from './types'

export type AggregationResult =
  | { ok: true; hours: HourlyMetric[] }
  | { ok: false; errors: string[] }

/** Missing values make a total unknown, even when other windows report it. */
function sumKnown(windows: MetricWindow[], field: 'requestCount' | 'errorCount' | 'durationSumSeconds' | 'durationCount' | 'observedSeconds'): number | null {
  if (windows.some((window) => window[field] === null)) return null
  return windows.reduce((sum, window) => sum + (window[field] ?? 0), 0)
}

/**
 * Aggregate disjoint application-level windows. Overlapping intervals cannot
 * be combined reliably without knowing whether their sources count the same
 * requests. Exact retries are deduplicated; conflicting retries are rejected.
 */
export function aggregateHourly(input: unknown): AggregationResult {
  if (!Array.isArray(input)) return { ok: false, errors: ['Provide an array of metric windows.'] }
  const unique = new Map<string, MetricWindow>()
  for (const item of input) {
    const mapped = mapMetricWindow(item)
    if (!mapped.ok) return mapped
    const previous = unique.get(mapped.value.idempotencyKey)
    if (previous && JSON.stringify(previous) !== JSON.stringify(mapped.value))
      return { ok: false, errors: ['Conflicting values for the same metric window.'] }
    unique.set(mapped.value.idempotencyKey, mapped.value)
  }
  const groups = new Map<string, MetricWindow[]>()
  for (const window of unique.values()) {
    const hour = new Date(Math.floor(Date.parse(window.windowStart) / 3_600_000) * 3_600_000).toISOString()
    const key = JSON.stringify([window.applicationId, hour])
    const group = groups.get(key) ?? []
    group.push(window)
    groups.set(key, group)
  }
  const hours: HourlyMetric[] = []
  for (const windows of groups.values()) {
    windows.sort((a, b) => a.windowStart.localeCompare(b.windowStart))
    for (let i = 1; i < windows.length; i++) {
      if (windows[i].windowStart < windows[i - 1].windowEnd)
        return { ok: false, errors: ['Overlapping application windows cannot be aggregated.'] }
    }
    const first = windows[0]
    const start = Math.floor(Date.parse(first.windowStart) / 3_600_000) * 3_600_000
    const requestCount = sumKnown(windows, 'requestCount')
    const errorCount = sumKnown(windows, 'errorCount')
    const durationSumSeconds = sumKnown(windows, 'durationSumSeconds')
    const durationCount = sumKnown(windows, 'durationCount')
    const observedSeconds = sumKnown(windows, 'observedSeconds')
    if ([requestCount, errorCount, durationCount].some((n) => n !== null && !Number.isSafeInteger(n)) ||
      (durationSumSeconds !== null && !Number.isFinite(durationSumSeconds)))
      return { ok: false, errors: ['Aggregated metrics exceed the supported numeric range.'] }
    const requestsPerSecond = requestCount === null || !observedSeconds ? null : requestCount / observedSeconds
    const meanLatencyMs = durationSumSeconds === null || !durationCount ? null : durationSumSeconds / durationCount * 1000
    const errorRate = errorCount === null || !requestCount ? null : errorCount / requestCount
    if ([requestsPerSecond, meanLatencyMs, errorRate].some((value) => value !== null && !Number.isFinite(value)))
      return { ok: false, errors: ['Derived metrics exceed the supported numeric range.'] }
    hours.push({
      applicationId: first.applicationId, hourStart: new Date(start).toISOString(), hourEnd: new Date(start + 3_600_000).toISOString(),
      requestCount, errorCount, durationSumSeconds, durationCount, observedSeconds,
      coverageRatio: observedSeconds === null ? null : observedSeconds / 3600,
      requestsPerSecond, meanLatencyMs, errorRate,
      sources: [...new Set(windows.map((window) => window.provenance.source))].sort(),
    })
  }
  return { ok: true, hours: hours.sort((a, b) => a.applicationId.localeCompare(b.applicationId) || a.hourStart.localeCompare(b.hourStart)) }
}
