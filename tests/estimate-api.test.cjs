const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

const resolve = Module._resolveFilename
Module._resolveFilename = function (request, parent, ...rest) {
  return resolve.call(this, request.startsWith('@/') ? path.join(__dirname, '..', request.slice(2)) : request, parent, ...rest)
}
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText, filename)

const { POST } = require('../app/api/estimate/route.ts')
const { GET: health } = require('../app/health/route.ts')
const { GET: apiHealth } = require('../app/api/health/route.ts')
const { createDefaultWorkload, validateWorkload } = require('../lib/workload/index.ts')
const { costInputFromWorkload, estimateCosts } = require('../lib/costs/index.ts')
const { assessWorkload } = require('../lib/recommendations/index.ts')
const workload = () => ({
  ...createDefaultWorkload(), name: 'Campus API', description: 'A campus application workload.',
})
const costSettings = () => ({
  saasBillableUsers: 125,
  resourceAssumptions: {
    saas: { storage: 'rate-card', transfer: 'not-separately-billed' },
    onPrem: { storage: 'not-separately-billed', transfer: 'rate-card' },
  },
})
const post = (body) => POST(new Request('http://localhost/api/estimate', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body,
}))

test('rate card totals reconcile for all five options', () => {
  const result = estimateCosts(costInputFromWorkload(workload(), costSettings()))
  assert.equal(result.status, 'ready')
  assert.deepEqual(result.options.map((option) => option.total), [5780, 4628, 7220, 19150, 12166.67])
})

test('recommendations are deterministic and respect required host control', () => {
  const input = { ...workload(), osControl: 'required', campusDataResidency: true }
  const result = assessWorkload(input)
  assert.equal(result.status, 'ready')
  assert.deepEqual(assessWorkload(input), result)
  assert.equal(result.serviceModels.find((item) => item.id === 'paas').compatibilityStatus, 'incompatible')
  assert.equal(result.serviceModels.find((item) => item.id === 'saas').compatibilityStatus, 'incompatible')
  assert.deepEqual(result.bestServiceModels.map((item) => item.id), ['iaas'])
  assert.equal(result.deploymentModels.every((item) => item.compatibilityStatus === 'conditional'), true)
})

test('complete workload returns all five options and matches Cost Intelligence', async () => {
  const w = workload()
  const settings = costSettings()
  const response = await post(JSON.stringify({ workload: w, costSettings: settings }))
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.currency, 'INR')
  assert.equal(body.period, 'month')
  assert.deepEqual(body.options.map((option) => option.id), ['on-demand', 'reserved', 'paas', 'saas', 'on-prem'])
  const checked = validateWorkload(w)
  assert.equal(checked.ok, true)
  const expected = estimateCosts(costInputFromWorkload(checked.value, settings))
  assert.deepEqual(body.options, expected.options)
})

test('direct workload preserves incomplete prices without substituting users', async () => {
  const response = await post(JSON.stringify(workload()))
  assert.equal(response.status, 200)
  const { options } = await response.json()
  assert.equal(options.length, 5)
  assert.equal(options.find((option) => option.id === 'saas').compute.amount, null)
  assert.equal(options.find((option) => option.id === 'saas').total, null)
  assert.equal(options.find((option) => option.id === 'on-prem').total, null)
})

test('invalid and missing workload fields produce structured validation errors', async () => {
  for (const input of [{}, { workload: {} }, { ...workload(), cpuCores: -1 }, null]) {
    const response = await post(JSON.stringify(input))
    assert.equal(response.status, 422)
    assert.equal((await response.json()).error.code, 'INVALID_WORKLOAD')
  }
})

test('invalid cost settings are reported', async () => {
  for (const settings of [{}, { ...costSettings(), saasBillableUsers: -1 }]) {
    const response = await post(JSON.stringify({ workload: workload(), costSettings: settings }))
    assert.equal(response.status, 422)
    assert.equal((await response.json()).error.code, 'INVALID_COST_SETTINGS')
  }
})

test('malformed and oversized JSON are rejected', async () => {
  const malformed = await post('{')
  assert.equal(malformed.status, 400)
  assert.equal((await malformed.json()).error.code, 'INVALID_JSON')
  const oversized = await post(' '.repeat(65_537))
  assert.equal(oversized.status, 413)
  assert.equal((await oversized.json()).error.code, 'REQUEST_TOO_LARGE')
})

test('both health routes return the CloudWise deployment metadata', async () => {
  const keys = ['VERCEL_GIT_COMMIT_SHA', 'GIT_COMMIT_SHA']
  const original = keys.map((key) => process.env[key])
  const vercelSha = 'a'.repeat(40)
  const configuredSha = 'b'.repeat(40)
  try {
    process.env.VERCEL_GIT_COMMIT_SHA = vercelSha
    process.env.GIT_COMMIT_SHA = configuredSha
    for (const handler of [health, apiHealth]) {
      const response = handler()
      assert.equal(response.status, 200)
      assert.deepEqual(await response.json(), { roll_no: '2500320100520', problem: 2, commit: vercelSha })
    }
    delete process.env.VERCEL_GIT_COMMIT_SHA
    assert.equal((await health().json()).commit, configuredSha)
    process.env.VERCEL_GIT_COMMIT_SHA = 'not-a-sha'
    delete process.env.GIT_COMMIT_SHA
    assert.deepEqual(await apiHealth().json(), { roll_no: '2500320100520', problem: 2, commit: null })
  } finally {
    keys.forEach((key, index) => {
      if (original[index] === undefined) delete process.env[key]
      else process.env[key] = original[index]
    })
  }
})
