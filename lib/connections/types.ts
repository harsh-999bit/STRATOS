/** Application-level, normalized HTTP aggregates derived from OpenTelemetry. */
export type MetricProvenance = {
  format: 'otel-http-aggregate-v1'
  source: string
}

export type MetricWindow = {
  applicationId: string
  windowStart: string
  windowEnd: string
  requestCount: number | null
  errorCount: number | null
  durationSumSeconds: number | null
  durationCount: number | null
  observedSeconds: number | null
  provenance: MetricProvenance
  idempotencyKey: string
}

export type ConnectedApplication = {
  id: string
  name: string
  createdAt: string
  updatedAt: string
}

export type HourlyMetric = {
  applicationId: string
  hourStart: string
  hourEnd: string
  requestCount: number | null
  errorCount: number | null
  durationSumSeconds: number | null
  durationCount: number | null
  observedSeconds: number | null
  coverageRatio: number | null
  requestsPerSecond: number | null
  meanLatencyMs: number | null
  errorRate: number | null
  sources: string[]
}

export type MappingResult =
  | { ok: true; value: MetricWindow }
  | { ok: false; errors: string[] }
