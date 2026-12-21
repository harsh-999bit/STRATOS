const { test, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

const resolve = Module._resolveFilename
const load = Module._load
const originalUrl = process.env.DATABASE_URL
const rows = new Map()
let failDatabase = false
let databaseFailure = null
const query = async (sql, params = []) => {
  if (databaseFailure) throw databaseFailure
  if (failDatabase) throw new Error('Simulated database failure')
  if (sql.startsWith('INSERT')) {
    const [id, name, summary, snapshot] = params
    const row = { id, name, summary: JSON.parse(summary), snapshot: JSON.parse(snapshot), created_at: new Date().toISOString() }
    rows.set(id, row)
    return [row]
  }
  if (sql.includes('ORDER BY')) return [...rows.values()]
    .filter((row) => !sql.includes('owner_id IS NULL') || !row.owner_id || row.is_public).reverse()
  if (sql.startsWith('DELETE')) {
    const row = rows.get(params[0])
    if (sql.includes('owner_id IS NULL') && row?.owner_id) return []
    rows.delete(params[0])
    return row ? [row] : []
  }
  const row = rows.get(params[0])
  return row && (!sql.includes('owner_id IS NULL') || !row.owner_id || row.is_public) ? [row] : []
}
Module._load = function (request, parent, ...rest) {
  if (request === 'server-only') return {}
  if (request === '@neondatabase/serverless') return { neon: (url) => {
    if (url === 'invalid') throw new Error('Invalid connection string')
    return { query }
  } }
  return load.call(this, request, parent, ...rest)
}
Module._resolveFilename = function (request, parent, ...rest) {
  return resolve.call(this, request.startsWith('@/') ? path.join(__dirname, '..', request.slice(2)) : request, parent, ...rest)
}
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, filename)

process.env.DATABASE_URL = 'postgresql://example.invalid/test'
const { createDefaultWorkload } = require('../lib/workload/defaults.ts')
const { createScenarioSnapshot } = require('../lib/scenarios/snapshot.ts')
const repo = require('../lib/scenarios/repository.ts')
const { describeDatabaseFailure } = require('../lib/scenarios/db-diagnostics.ts')
const { scenarioRows } = require('../lib/scenarios/presentation.ts')
const collectionRoute = require('../app/api/scenarios/route.ts')
const itemRoute = require('../app/api/scenarios/[id]/route.ts')
const compareRoute = require('../app/api/scenarios/compare/route.ts')
const input = () => ({
  name: 'Example scenario',
  workload: { ...createDefaultWorkload(), name: 'Campus API', description: 'A workload for campus applications.' },
  costSettings: { saasBillableUsers: 42, resourceAssumptions: {
    saas: { storage: 'rate-card', transfer: 'not-separately-billed' },
    onPrem: { storage: 'not-separately-billed', transfer: 'rate-card' },
  } },
  vmProfile: 'Medium',
})
after(() => {
  if (originalUrl === undefined) delete process.env.DATABASE_URL
  else process.env.DATABASE_URL = originalUrl
})

test('snapshots use existing engines and preserve input', () => {
  const request = input()
  const original = JSON.stringify(request)
  const result = createScenarioSnapshot(request)
  assert.equal(result.ok, true)
  assert.equal(result.snapshot.recommendations.status, 'ready')
  assert.equal(result.snapshot.costs.options.length, 5)
  assert.equal(result.snapshot.simulation.vm.name, 'Medium')
  assert.equal(result.snapshot.simulation.elastic.hours.length, 24)
  assert.equal(scenarioRows(result.snapshot).length, 4)
  assert.equal(JSON.stringify(request), original)
  assert.equal(createScenarioSnapshot({ ...request, vmProfile: null }).snapshot.simulation, null)
})

test('rejects incomplete workloads, invalid assumptions and profiles', () => {
  for (const request of [null, {}, { ...input(), name: 'x' }, { ...input(), workload: {} },
    { ...input(), vmProfile: 'unknown' }, { ...input(), costSettings: { ...input().costSettings, saasBillableUsers: -1 } },
    { ...input(), costSettings: {} }]) assert.equal(createScenarioSnapshot(request).ok, false)
})

test('save, list, retrieve, compare and delete through the repository', async () => {
  const a = await repo.saveScenario(input())
  const b = await repo.saveScenario({ ...input(), name: 'Second scenario', vmProfile: null })
  assert.notEqual(a.id, b.id)
  assert.equal((await repo.listScenarios())[0].id, b.id)
  assert.deepEqual((await repo.getScenario(a.id)).snapshot, a.snapshot)
  const pair = await repo.compareScenarios(a.id, b.id)
  assert.equal(pair[1].snapshot.simulation, null)
  await assert.rejects(repo.compareScenarios(a.id, a.id), (e) => e.status === 400)
  await assert.rejects(repo.getScenario('invalid'), (e) => e.status === 400)
  await repo.deleteScenario(a.id)
  await assert.rejects(repo.getScenario(a.id), (e) => e.status === 404)
  await assert.rejects(repo.deleteScenario(a.id), (e) => e.status === 404)
})

test('database failures and missing configuration return a safe unavailable error', async () => {
  failDatabase = true
  try { await assert.rejects(repo.listScenarios(), (e) => e.status === 503 && !e.message.includes('Simulated')) }
  finally { failDatabase = false }
  delete process.env.DATABASE_URL
  try { await assert.rejects(repo.listScenarios(), (e) => e.status === 503) }
  finally { process.env.DATABASE_URL = 'postgresql://example.invalid/test' }
  process.env.DATABASE_URL = 'invalid'
  try { await assert.rejects(repo.listScenarios(), (e) => e.status === 503 && !e.message.includes('Invalid connection string')) }
  finally { process.env.DATABASE_URL = 'postgresql://example.invalid/test' }
})

test('database diagnostics identify schema failures without logging driver messages', async () => {
  const logs = []
  const original = console.error
  console.error = (...args) => logs.push(args)
  databaseFailure = Object.assign(new Error('private connection details'), { code: '42703' })
  try {
    await assert.rejects(repo.listScenarios(), (error) => error.status === 503)
    assert.equal(logs[0][1].category, 'missing_column')
    assert.equal(logs[0][1].sqlState, '42703')
    assert.equal(JSON.stringify(logs).includes('private connection details'), false)
    assert.deepEqual(describeDatabaseFailure({ sourceError: { code: 'ENOTFOUND' } }), {
      category: 'network_error', networkCode: 'ENOTFOUND',
    })
    assert.deepEqual(describeDatabaseFailure({ code: 'private connection details' }), { category: 'query_failed' })
  } finally {
    databaseFailure = null
    console.error = original
  }
})

test('owned scenarios remain private unless explicitly shared and cannot be deleted anonymously', async () => {
  const saved = await repo.saveScenario(input())
  const row = rows.get(saved.id)
  row.owner_id = 'existing-owner'
  try {
    assert.equal((await repo.listScenarios()).some((item) => item.id === saved.id), false)
    await assert.rejects(repo.getScenario(saved.id), (e) => e.status === 404)
    await assert.rejects(repo.deleteScenario(saved.id), (e) => e.status === 404)
    row.is_public = true
    assert.equal((await repo.getScenario(saved.id)).id, saved.id)
    await assert.rejects(repo.deleteScenario(saved.id), (e) => e.status === 404)
  } finally { rows.delete(saved.id) }
})

test('HTTP routes return appropriate statuses for invalid and saved scenarios', async () => {
  const request = (body) => new Request('http://localhost/api/scenarios', { method: 'POST', body })
  assert.equal((await collectionRoute.POST(request('{'))).status, 400)
  assert.equal((await collectionRoute.POST(request('é'.repeat(50_001)))).status, 413)
  assert.equal((await collectionRoute.POST(request('{}'))).status, 400)
  const response = await collectionRoute.POST(request(JSON.stringify(input())))
  assert.equal(response.status, 201)
  const saved = await response.json()
  const context = { params: Promise.resolve({ id: saved.id }) }
  const req = new Request('http://localhost/api/scenarios')
  assert.equal((await collectionRoute.GET()).status, 200)
  assert.equal((await itemRoute.GET(req, context)).status, 200)
  assert.equal((await compareRoute.GET(new Request(`http://localhost/api/scenarios/compare?left=${saved.id}&right=${saved.id}`))).status, 400)
  assert.equal((await itemRoute.DELETE(req, context)).status, 204)
  assert.equal((await itemRoute.GET(req, context)).status, 404)
})
