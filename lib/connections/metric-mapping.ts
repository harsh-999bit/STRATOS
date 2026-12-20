import type { MappingResult, MetricWindow } from './types'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
export const isApplicationId = (value: unknown): value is string =>
  typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)

function utcTime(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)) return null
  const time = Date.parse(value)
  if (!Number.isFinite(time)) return null
  const canonical = new Date(time).toISOString()
  if (canonical !== (value.includes('.') ? value : value.replace('Z', '.000Z')) ||
    canonical < '1970-01-01T00:00:00.000Z' || canonical > '9998-12-31T23:59:59.999Z') return null
  return time
}

const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const nonnegative = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const optional = (value: unknown, valid: (v: unknown) => v is number): number | null | undefined =>
  value == null ? null : valid(value) ? value : undefined

/** Stable identity for a normalized application-level source interval. */
export function metricWindowKey(applicationId: string, source: string, start: string, end: string): string {
  return JSON.stringify([applicationId.toLowerCase(), source, start, end])
}

/** Maps an OpenTelemetry-derived aggregate. This is not an OTLP receiver. */
export function mapMetricWindow(input: unknown): MappingResult {
  if (!record(input) || !isApplicationId(input.applicationId) || !record(input.provenance))
    return { ok: false, errors: ['Provide an application ID and metric provenance.'] }
  const { format, source } = input.provenance
  if (format !== 'otel-http-aggregate-v1' || typeof source !== 'string' || !source.trim() || source.trim().length > 120)
    return { ok: false, errors: ['Provide a supported format and a source of 1–120 characters.'] }
  const start = utcTime(input.windowStart)
  const end = utcTime(input.windowEnd)
  const hour = 3_600_000
  if (start === null || end === null || end <= start || end > Math.floor(start / hour) * hour + hour)
    return { ok: false, errors: ['Provide a valid UTC interval contained within one hour.'] }
  const requestCount = optional(input.requestCount, count)
  const errorCount = optional(input.errorCount, count)
  const durationCount = optional(input.durationCount, count)
  const durationSumSeconds = optional(input.durationSumSeconds, nonnegative)
  const observedSeconds = optional(input.observedSeconds, nonnegative)
  if ([requestCount, errorCount, durationCount, durationSumSeconds, observedSeconds].includes(undefined))
    return { ok: false, errors: ['Metric values must be finite and nonnegative, and counts must be safe integers.'] }
  if ((errorCount !== null && requestCount !== null && errorCount! > requestCount!) ||
    (durationCount !== null && requestCount !== null && durationCount! > requestCount!) ||
    (observedSeconds !== null && (observedSeconds! <= 0 || observedSeconds! > (end - start) / 1000)) ||
    ((durationCount === null) !== (durationSumSeconds === null)) ||
    (durationCount === 0 && durationSumSeconds !== 0) ||
    [requestCount, errorCount, durationCount].every((value) => value === null))
    return { ok: false, errors: ['Metric counts, duration and coverage must be consistent with the interval.'] }
  const windowStart = new Date(start).toISOString()
  const windowEnd = new Date(end).toISOString()
  const applicationId = input.applicationId.toLowerCase()
  const value: MetricWindow = {
    applicationId, windowStart, windowEnd, requestCount: requestCount!, errorCount: errorCount!,
    durationCount: durationCount!, durationSumSeconds: durationSumSeconds!, observedSeconds: observedSeconds!,
    provenance: { format, source: source.trim() },
    idempotencyKey: metricWindowKey(applicationId, source.trim(), windowStart, windowEnd),
  }
  return { ok: true, value }
}
