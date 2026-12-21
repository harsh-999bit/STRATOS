import 'server-only'
import { randomUUID } from 'node:crypto'
import { neon, type NeonQueryFunction } from '@neondatabase/serverless'
import { isApplicationId, mapMetricWindow } from './metric-mapping'
import type { ConnectedApplication, MetricWindow } from './types'

export class ConnectionsRepositoryError extends Error {
  constructor(public code: 'invalid' | 'not-found' | 'conflict' | 'unavailable', message: string) { super(message) }
}

export type ConnectionsQuery = (sql: string, params?: (string | null)[]) => Promise<Record<string, unknown>[]>

function nameFrom(value: unknown): string {
  if (typeof value !== 'string' || [...value.trim()].length < 2 || [...value.trim()].length > 100 || /[\u0000-\u001f\uD800-\uDFFF]/u.test(value))
    throw new ConnectionsRepositoryError('invalid', 'Enter an application name between 2 and 100 characters.')
  return value.trim()
}

function timestamp(value: unknown): string {
  const date = value instanceof Date ? value : new Date(String(value))
  if (!Number.isFinite(date.getTime())) throw new ConnectionsRepositoryError('unavailable', 'Stored application data is unavailable.')
  return date.toISOString()
}

function application(row: Record<string, unknown>): ConnectedApplication {
  if (!isApplicationId(row.id) || typeof row.name !== 'string')
    throw new ConnectionsRepositoryError('unavailable', 'Stored application data is unavailable.')
  return { id: row.id, name: row.name, createdAt: timestamp(row.created_at), updatedAt: timestamp(row.updated_at) }
}

function metric(row: Record<string, unknown>): MetricWindow {
  const numeric = (value: unknown) => value == null ? null : typeof value === 'string' && value.trim() ? Number(value) : value
  const mapped = mapMetricWindow({
    applicationId: row.application_id, windowStart: timestamp(row.window_start), windowEnd: timestamp(row.window_end),
    requestCount: numeric(row.request_count), errorCount: numeric(row.error_count),
    durationSumSeconds: numeric(row.duration_sum_seconds), durationCount: numeric(row.duration_count),
    observedSeconds: numeric(row.observed_seconds), provenance: row.provenance,
  })
  if (!mapped.ok || mapped.value.idempotencyKey !== row.idempotency_key)
    throw new ConnectionsRepositoryError('unavailable', 'Stored metric data is unavailable.')
  return mapped.value
}

const columns = 'application_id, window_start, window_end, request_count, error_count, duration_sum_seconds, duration_count, observed_seconds, provenance, idempotency_key'

/** Internal data-access seam. No HTTP routes expose these operations in Phase 1A. */
export function createConnectionsRepository(query: ConnectionsQuery) {
  async function getApplication(id: string): Promise<ConnectedApplication | null> {
    if (!isApplicationId(id)) throw new ConnectionsRepositoryError('invalid', 'Invalid application ID.')
    const rows = await query('SELECT id, name, created_at, updated_at FROM connected_applications WHERE id = $1::uuid AND owner_id IS NULL', [id])
    return rows.length ? application(rows[0]) : null
  }
  return {
    getApplication,
    async createApplication(name: unknown): Promise<ConnectedApplication> {
      const rows = await query(
        'INSERT INTO connected_applications (id, name) VALUES ($1::uuid, $2) RETURNING id, name, created_at, updated_at',
        [randomUUID(), nameFrom(name)],
      )
      return application(rows[0])
    },
    async listApplications(): Promise<ConnectedApplication[]> {
      const rows = await query('SELECT id, name, created_at, updated_at FROM connected_applications WHERE owner_id IS NULL ORDER BY created_at DESC, id DESC')
      return rows.map(application)
    },
    async saveMetricWindow(input: unknown): Promise<{ window: MetricWindow; inserted: boolean }> {
      const mapped = mapMetricWindow(input)
      if (!mapped.ok) throw new ConnectionsRepositoryError('invalid', mapped.errors.join(' '))
      const w = mapped.value
      if (!await getApplication(w.applicationId)) throw new ConnectionsRepositoryError('not-found', 'Application not found.')
      const rows = await query(
        `INSERT INTO application_metric_windows (${columns}) VALUES ($1::uuid, $2::timestamptz, $3::timestamptz, $4::bigint, $5::bigint, $6::double precision, $7::bigint, $8::double precision, $9::jsonb, $10) ON CONFLICT DO NOTHING RETURNING ${columns}`,
        [w.applicationId, w.windowStart, w.windowEnd, w.requestCount?.toString() ?? null, w.errorCount?.toString() ?? null,
          w.durationSumSeconds?.toString() ?? null, w.durationCount?.toString() ?? null, w.observedSeconds?.toString() ?? null,
          JSON.stringify(w.provenance), w.idempotencyKey],
      )
      if (rows.length) return { window: metric(rows[0]), inserted: true }
      const existing = await query(
        `SELECT ${columns} FROM application_metric_windows WHERE application_id = $1::uuid AND idempotency_key = $2`,
        [w.applicationId, w.idempotencyKey],
      )
      if (!existing.length) throw new ConnectionsRepositoryError('conflict', 'The metric window overlaps an existing window.')
      const stored = metric(existing[0])
      if (JSON.stringify(stored) !== JSON.stringify(w)) throw new ConnectionsRepositoryError('conflict', 'The window already exists with different values.')
      return { window: stored, inserted: false }
    },
    async listMetricWindows(id: string): Promise<MetricWindow[]> {
      if (!await getApplication(id)) throw new ConnectionsRepositoryError('not-found', 'Application not found.')
      const rows = await query(
        `SELECT ${columns} FROM application_metric_windows WHERE application_id = $1::uuid ORDER BY window_start, window_end, idempotency_key`, [id],
      )
      return rows.map(metric)
    },
  }
}

export function getConnectionsRepository() {
  const url = process.env.DATABASE_URL
  if (!url) throw new ConnectionsRepositoryError('unavailable', 'Connection storage is not configured.')
  let sql: NeonQueryFunction<false, false>
  try { sql = neon(url) }
  catch { throw new ConnectionsRepositoryError('unavailable', 'Connection storage is not configured correctly.') }
  return createConnectionsRepository(async (query, params = []) => {
    try { return await sql.query(query, params) }
    catch { throw new ConnectionsRepositoryError('unavailable', 'Connection storage is unavailable.') }
  })
}
