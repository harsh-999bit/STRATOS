const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const Module = require('node:module')
const path = require('node:path')
const ts = require('typescript')

const load = Module._load
const resolve = Module._resolveFilename
Module._resolveFilename = function (request, parent, ...rest) {
  return resolve.call(this, request.startsWith('@/') ? path.join(__dirname, '..', request.slice(2)) : request, parent, ...rest)
}
Module._load = function (request, parent, ...rest) {
  if (request === 'server-only') return {}
  return load.call(this, request, parent, ...rest)
}
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, filename)

const { mapMetricWindow } = require('../lib/connections/metric-mapping.ts')
const { aggregateHourly } = require('../lib/connections/aggregation.ts')
const { createConnectionsRepository } = require('../lib/connections/repository.ts')
const { createConnectedWorkloadDraft } = require('../lib/connections/workload-draft.ts')
const { connectedReviewValues, validateConnectedReview, acceptConnectedReview } = require('../lib/connections/workload-review.ts')
const { createDefaultWorkload } = require('../lib/workload/defaults.ts')
const { getWorkloadRepository } = require('../lib/workload/repository.ts')
const id = '123e4567-e89b-42d3-a456-426614174000'
const window = (overrides = {}) => ({
  applicationId: id, windowStart: '2026-01-01T10:00:00Z', windowEnd: '2026-01-01T10:30:00Z',
  requestCount: 1800, errorCount: 18, durationSumSeconds: 90, durationCount: 1800,
  observedSeconds: 1800, provenance: { format: 'otel-http-aggregate-v1', source: 'test' }, ...overrides,
})

test('connected workload drafts preserve missing inputs and require a full UTC day for daily averages', () => {
  const dayStart = '2026-01-01T00:00:00.000Z'
  const hours = Array.from({ length: 24 }, (_, i) => window({
    windowStart: new Date(Date.parse(dayStart) + i * 3600000).toISOString(),
    windowEnd: new Date(Date.parse(dayStart) + (i + 1) * 3600000).toISOString(),
    requestCount: 3600, errorCount: 36, durationCount: 3600, durationSumSeconds: 180, observedSeconds: 3600,
  }))
  const complete = createConnectedWorkloadDraft(id, dayStart, hours)
  assert.equal(complete.ok, true)
  assert.equal(complete.draft.averageRequestsPerSecond, 1)
  assert.equal(complete.draft.averageProcessingMs, 50)
  assert.equal(complete.draft.missingFields.includes('dailyActiveUsers'), true)
  const partial = createConnectedWorkloadDraft(id, dayStart, hours.slice(0, 2))
  assert.equal(partial.draft.averageRequestsPerSecond, null)
  assert.equal(partial.draft.averageProcessingMs, null)
  assert.equal(partial.draft.hourlyRequestsPerSecond[2], null)
  assert.equal(createConnectedWorkloadDraft(id, dayStart, [window({ applicationId: '123e4567-e89b-42d3-a456-426614174001' })]).ok, false)
  assert.equal(createConnectedWorkloadDraft(id, '2026-02-30T00:00:00.000Z', []).ok, false)
})

test('review requires manual completion and saves a new inactive workload before engine handoff', async () => {
  const dayStart = '2026-01-01T00:00:00.000Z'
  const hours = Array.from({ length: 24 }, (_, i) => window({
    windowStart: new Date(Date.parse(dayStart) + i * 3600000).toISOString(),
    windowEnd: new Date(Date.parse(dayStart) + (i + 1) * 3600000).toISOString(),
    requestCount: 3600, errorCount: 36, durationCount: 3600, durationSumSeconds: 180, observedSeconds: 3600,
  }))
  const draft = createConnectedWorkloadDraft(id, dayStart, hours).draft
  const values = connectedReviewValues(draft)
  assert.equal(values.dailyActiveUsers, null)
  assert.equal(values.cpuCores, null)
  assert.equal(values.averageProcessingMs, 50)
  assert.equal(validateConnectedReview(values).ok, false)
  let saves = 0
  assert.equal((await acceptConnectedReview(values, { save: async () => { saves++ } })).ok, false)
  assert.equal(saves, 0)
  const partial = createConnectedWorkloadDraft(id, dayStart, hours.slice(0, 1)).draft
  assert.equal(connectedReviewValues(partial).hourlyRequestsPerSecond[1], null)
  assert.equal(connectedReviewValues({ ...draft, averageProcessingMs: 50.5 }).averageProcessingMs, null)

  const previousWindow = global.window
  const storage = new Map()
  global.window = {
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    dispatchEvent: () => true,
  }
  try {
    const repo = getWorkloadRepository()
    const manual = { ...createDefaultWorkload(), name: 'Existing', description: 'Existing manual workload.' }
    const active = await repo.save(manual)
    const reviewed = {
      ...manual, ...values, name: 'Observed workload', description: 'Reviewed application workload.',
      category: manual.category, dailyActiveUsers: manual.dailyActiveUsers, peakConcurrentUsers: manual.peakConcurrentUsers,
      cpuCores: manual.cpuCores, ramGb: manual.ramGb, storageGb: manual.storageGb,
      monthlyOutboundGb: manual.monthlyOutboundGb, monthlyBudgetInr: manual.monthlyBudgetInr,
      availability: manual.availability, dataSensitivity: manual.dataSensitivity, osControl: manual.osControl,
      campusDataResidency: manual.campusDataResidency,
    }
    assert.equal((await acceptConnectedReview({ ...reviewed, cpuCores: -1 }, repo)).ok, false)
    const saved = await acceptConnectedReview(reviewed, repo)
    assert.equal(saved.ok, true)
    assert.notEqual(saved.workload.id, active.id)
    assert.equal((await repo.getActive()).id, active.id)
    const accepted = await repo.setActive(saved.workload.id)
    const { assessWorkload } = require('../lib/recommendations/index.ts')
    const { costInputFromWorkload, estimateCosts } = require('../lib/costs/index.ts')
    const { simulateWorkload } = require('../lib/simulator/index.ts')
    assert.equal(assessWorkload(accepted).status, 'ready')
    const costInput = costInputFromWorkload(accepted, {
      saasBillableUsers: null, resourceAssumptions: {
        saas: { storage: 'unknown', transfer: 'unknown' }, onPrem: { storage: 'unknown', transfer: 'unknown' },
      },
    })
    assert.equal(estimateCosts(costInput).options.length, 5)
    assert.equal(simulateWorkload(accepted).status, 'ready')
  } finally {
    if (previousWindow === undefined) delete global.window
    else global.window = previousWindow
  }
})

test('maps UTC windows and creates stable identities', () => {
  const a = mapMetricWindow(window())
  const b = mapMetricWindow(window({ windowStart: '2026-01-01T10:00:00.000Z' }))
  assert.equal(a.ok, true)
  assert.deepEqual(a, b)
  assert.equal(a.value.windowStart, '2026-01-01T10:00:00.000Z')
  assert.equal(mapMetricWindow(window({ windowEnd: '2026-01-01T11:01:00Z' })).ok, false)
  assert.equal(mapMetricWindow(window({ windowStart: '2026-02-30T10:00:00Z' })).ok, false)
  assert.equal(mapMetricWindow(window({ requestCount: -1 })).ok, false)
  assert.equal(mapMetricWindow(window({ errorCount: 1801 })).ok, false)
  assert.equal(mapMetricWindow(window({ observedSeconds: 1801 })).ok, false)
  assert.equal(mapMetricWindow(window({ durationCount: null })).ok, false)
  assert.equal(mapMetricWindow(window({ durationCount: 1801 })).ok, false)
  assert.equal(mapMetricWindow(window({ requestCount: 0, errorCount: 0, durationCount: 1 })).ok, false)
  assert.equal(mapMetricWindow(window({ requestCount: 0, errorCount: 0, durationCount: 0, durationSumSeconds: 0 })).ok, true)
  assert.equal(mapMetricWindow(window({ requestCount: null, errorCount: null })).ok, true)
})

test('aggregates disjoint windows using observed duration and weighted latency', () => {
  const result = aggregateHourly([window(), window({
    windowStart: '2026-01-01T10:30:00Z', windowEnd: '2026-01-01T11:00:00Z',
    requestCount: 3600, errorCount: 36, durationSumSeconds: 360, durationCount: 3600,
  })])
  assert.equal(result.ok, true)
  const hour = result.hours[0]
  assert.equal(result.hours.length, 1)
  assert.equal(hour.requestsPerSecond, 1.5)
  assert.equal(hour.meanLatencyMs, 450 / 5400 * 1000)
  assert.equal(hour.errorRate, 0.01)
  assert.equal(hour.coverageRatio, 1)
})

test('missing values remain unknown and zero denominators do not invent rates', () => {
  const missing = aggregateHourly([window({ errorCount: null, observedSeconds: null, durationCount: null, durationSumSeconds: null })])
  assert.equal(missing.ok, true)
  assert.equal(missing.hours[0].errorRate, null)
  assert.equal(missing.hours[0].requestsPerSecond, null)
  assert.equal(missing.hours[0].meanLatencyMs, null)
  assert.equal(missing.hours[0].coverageRatio, null)
  const zero = aggregateHourly([window({ requestCount: 0, errorCount: 0, durationCount: 0, durationSumSeconds: 0 })])
  assert.equal(zero.hours[0].requestsPerSecond, 0)
  assert.equal(zero.hours[0].errorRate, null)
  assert.equal(zero.hours[0].meanLatencyMs, null)
})

test('deduplicates identical retries and rejects conflicts and overlap', () => {
  const result = aggregateHourly([window(), window()])
  assert.equal(result.ok, true)
  assert.equal(result.hours[0].requestCount, 1800)
  assert.equal(aggregateHourly([window(), window({ requestCount: 1801 })]).ok, false)
  assert.equal(aggregateHourly([window(), window({ provenance: { format: 'otel-http-aggregate-v1', source: 'other' } })]).ok, false)
  assert.equal(aggregateHourly([]).hours.length, 0)
  assert.equal(aggregateHourly([window({ observedSeconds: Number.MIN_VALUE })]).ok, false)
})

test('repository persists and retrieves windows idempotently with an isolated query adapter', async () => {
  const apps = new Map()
  const windows = new Map()
  const query = async (sql, params = []) => {
    if (sql.startsWith('INSERT INTO connected_applications')) {
      const row = { id: params[0], name: params[1], created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z' }
      apps.set(row.id, row)
      return [row]
    }
    if (sql.startsWith('SELECT id, name')) return params.length ? (apps.has(params[0]) ? [apps.get(params[0])] : []) : [...apps.values()]
    if (sql.startsWith('INSERT INTO application_metric_windows')) {
      const [application_id, window_start, window_end, request_count, error_count, duration_sum_seconds, duration_count, observed_seconds, provenance, idempotency_key] = params
      const key = application_id + idempotency_key
      if (windows.has(key)) return []
      for (const row of windows.values()) {
        if (row.application_id === application_id && window_start < row.window_end && row.window_start < window_end) return []
      }
      const row = { application_id, window_start, window_end, request_count, error_count, duration_sum_seconds, duration_count, observed_seconds, provenance: JSON.parse(provenance), idempotency_key }
      windows.set(key, row)
      return [row]
    }
    if (sql.includes('FROM application_metric_windows')) {
      if (params.length === 2) return windows.has(params[0] + params[1]) ? [windows.get(params[0] + params[1])] : []
      return [...windows.values()].filter((row) => row.application_id === params[0])
    }
    throw new Error('Unexpected query')
  }
  const repo = createConnectionsRepository(query)
  await assert.rejects(repo.createApplication(''), /application name/)
  const app = await repo.createApplication('Orders')
  await assert.rejects(repo.createApplication('😀'), /application name/)
  assert.equal((await repo.createApplication('😀😀')).name, '😀😀')
  assert.equal((await repo.createApplication('😀'.repeat(100))).name, '😀'.repeat(100))
  await assert.rejects(repo.createApplication('😀'.repeat(101)), /application name/)
  await assert.rejects(repo.createApplication('a\ud800'), /application name/)
  assert.equal((await repo.listApplications()).some((item) => item.name === 'Orders'), true)
  assert.equal((await repo.getApplication(app.id)).id, app.id)
  const input = window({ applicationId: app.id })
  assert.equal((await repo.saveMetricWindow(input)).inserted, true)
  assert.equal((await repo.saveMetricWindow(input)).inserted, false)
  await assert.rejects(repo.saveMetricWindow({ ...input, requestCount: 1801 }), /different values/)
  assert.equal((await repo.listMetricWindows(app.id)).length, 1)
  await assert.rejects(repo.saveMetricWindow(window()), /not found/)
  const adjacent = window({ applicationId: app.id, windowStart: '2026-01-01T10:30:00.000Z', windowEnd: '2026-01-01T11:00:00.000Z' })
  assert.equal((await repo.saveMetricWindow(adjacent)).inserted, true)
  const overlap = window({ applicationId: app.id, windowStart: '2026-01-01T10:15:00.000Z', windowEnd: '2026-01-01T10:45:00.000Z' })
  await assert.rejects(repo.saveMetricWindow(overlap), /overlaps/)
  const other = await repo.createApplication('Other app')
  assert.equal((await repo.saveMetricWindow({ ...input, applicationId: other.id })).inserted, true)
  const concurrent = await Promise.all([repo.saveMetricWindow(input), repo.saveMetricWindow(input)])
  assert.deepEqual(concurrent.map((result) => result.inserted), [false, false])
  const third = await repo.createApplication('Third app')
  const race = await Promise.allSettled([
    repo.saveMetricWindow(window({ applicationId: third.id })),
    repo.saveMetricWindow(window({ applicationId: third.id, windowStart: '2026-01-01T10:15:00Z', windowEnd: '2026-01-01T10:45:00Z' })),
  ])
  assert.equal(race.filter((result) => result.status === 'fulfilled').length, 1)
  assert.equal(race.find((result) => result.status === 'rejected').reason.code, 'conflict')
  const fourth = await repo.createApplication('Fourth app')
  const duplicateRace = await Promise.all([
    repo.saveMetricWindow(window({ applicationId: fourth.id })),
    repo.saveMetricWindow(window({ applicationId: fourth.id })),
  ])
  assert.deepEqual(duplicateRace.map((result) => result.inserted).sort(), [false, true])
})
