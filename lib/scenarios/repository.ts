import 'server-only'
import { randomUUID } from 'node:crypto'
import { neon, type NeonQueryFunction } from '@neondatabase/serverless'
import { createScenarioSnapshot } from './snapshot'
import { describeDatabaseFailure, logScenarioDatabaseFailure } from './db-diagnostics'
import type { Scenario, ScenarioSnapshot, ScenarioSummary } from './types'

export class ScenarioError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export const isScenarioId = (id: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)

function checkId(id: string) {
  if (!isScenarioId(id)) throw new ScenarioError(400, 'Invalid scenario ID.')
}

type Query = (query: string, params?: string[]) => Promise<Record<string, unknown>[]>

function database(): Query {
  const url = process.env.DATABASE_URL?.trim()
  if (!url) {
    logScenarioDatabaseFailure('configuration', 'missing_database_url')
    throw new ScenarioError(503, 'Scenario storage is not configured.')
  }
  let sql: NeonQueryFunction<false, false>
  try {
    const parsed = new URL(url)
    if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !parsed.hostname || !parsed.pathname.slice(1))
      throw new Error('Invalid database URL')
    // Preserve the supplied Neon hostname, including its optional -pooler suffix.
    sql = neon(url)
  } catch {
    logScenarioDatabaseFailure('configuration', 'invalid_database_url')
    throw new ScenarioError(503, 'Scenario storage is not configured correctly.')
  }
  return async (query, params = []) => {
    try {
      return await sql.query(query, params)
    } catch (error) {
      const details = describeDatabaseFailure(error)
      const keyword = query.trimStart().split(/\s+/, 1)[0].toUpperCase()
      const operation = ['SELECT', 'INSERT', 'DELETE'].includes(keyword) ? keyword : 'OTHER'
      logScenarioDatabaseFailure('query', details.category, details, operation)
      throw new ScenarioError(503, 'Scenario storage is unavailable. Check the database setup and try again.')
    }
  }
}

function summary(row: Record<string, unknown>): ScenarioSummary {
  const metrics = row.summary as Pick<ScenarioSummary, 'workloadName' | 'peakRps' | 'serviceModels' | 'deploymentModels'>
  return {
    id: String(row.id), name: String(row.name), createdAt: new Date(String(row.created_at)).toISOString(),
    workloadName: metrics.workloadName, peakRps: metrics.peakRps,
    serviceModels: metrics.serviceModels, deploymentModels: metrics.deploymentModels,
  }
}

function scenario(row: Record<string, unknown>): Scenario {
  const snapshot = row.snapshot as ScenarioSnapshot
  if (!snapshot || snapshot.version !== 1) throw new ScenarioError(503, 'This scenario format is unavailable.')
  return { ...summary(row), snapshot }
}

export async function saveScenario(input: unknown): Promise<Scenario> {
  const result = createScenarioSnapshot(input)
  if (!result.ok) throw new ScenarioError(400, result.error)
  const { snapshot, name } = result
  const metrics = {
    workloadName: snapshot.workload.name, peakRps: snapshot.recommendations.traffic.peak,
    serviceModels: snapshot.recommendations.bestServiceModels.map((item) => item.name),
    deploymentModels: snapshot.recommendations.bestDeploymentModels.map((item) => item.name),
  }
  const rows = await database()(
    'INSERT INTO scenarios (id, name, summary, snapshot) VALUES ($1::uuid, $2, $3::jsonb, $4::jsonb) RETURNING id, name, created_at, summary, snapshot',
    [randomUUID(), name, JSON.stringify(metrics), JSON.stringify(snapshot)],
  )
  return scenario(rows[0])
}

export async function listScenarios(): Promise<ScenarioSummary[]> {
  const rows = await database()('SELECT id, name, created_at, summary FROM scenarios WHERE owner_id IS NULL OR is_public = true ORDER BY created_at DESC, id DESC')
  return rows.map(summary)
}

export async function getScenario(id: string): Promise<Scenario> {
  checkId(id)
  const rows = await database()('SELECT id, name, created_at, summary, snapshot FROM scenarios WHERE id = $1::uuid AND (owner_id IS NULL OR is_public = true)', [id])
  if (!rows.length) throw new ScenarioError(404, 'Scenario not found.')
  return scenario(rows[0])
}

export async function deleteScenario(id: string): Promise<void> {
  checkId(id)
  const rows = await database()('DELETE FROM scenarios WHERE id = $1::uuid AND owner_id IS NULL RETURNING id', [id])
  if (!rows.length) throw new ScenarioError(404, 'Scenario not found.')
}

export async function compareScenarios(left: string, right: string): Promise<[Scenario, Scenario]> {
  checkId(left)
  checkId(right)
  if (left.toLowerCase() === right.toLowerCase()) throw new ScenarioError(400, 'Choose two different scenarios.')
  return Promise.all([getScenario(left), getScenario(right)])
}
