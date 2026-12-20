const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
const ts = require('typescript')

// Load the actual TypeScript engine using the project's existing TypeScript dependency.
const resolveFilename = Module._resolveFilename
Module._resolveFilename = function (request, parent, ...rest) {
  const resolved = request.startsWith('@/') ? path.join(__dirname, '..', request.slice(2)) : request
  return resolveFilename.call(this, resolved, parent, ...rest)
}
require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8')
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  module._compile(output, filename)
}

const {
  simulateElasticity, simulateWorkload, compareStrategies, getVmProfile, VM_PROFILES,
} = require('../lib/simulator/index.ts')
const { CLOUDWISE_RATE_CARD } = require('../lib/costs/rate-card.ts')
const curve = (value) => Array(24).fill(value)
const result = (outcome) => {
  assert.equal(outcome.status, 'ready', JSON.stringify(outcome))
  return outcome.result
}
const run = (traffic, profile = 'Small') => result(simulateWorkload({ hourlyRequestsPerSecond: traffic }, profile))
const small = getVmProfile('Small')
const runWithVm = (traffic) => result(simulateElasticity(traffic, small))

for (const profile of ['Small', 'Medium', 'Large']) {
  test(`causal elastic prefix with ${profile} VM`, () => {
    const baseline = curve(150)
    const spike = baseline.slice()
    spike[23] = 500
    const a = run(baseline, profile)
    const b = run(spike, profile)
    assert.equal(a.vm.name, profile)
    assert.deepEqual(a.vm, b.vm)
    assert.deepEqual(a.elastic.hours.slice(0, 23), b.elastic.hours.slice(0, 23))
    assert.deepEqual(a.elastic.actions.filter((event) => event.triggeredHour < 23),
      b.elastic.actions.filter((event) => event.triggeredHour < 23))
    assert(b.elastic.hours[23].breach)
    assert.equal(b.elastic.hours[23].action, null)
    assert.equal(b.elastic.hours[23].activeInstances, b.elastic.hours[22].action?.to ?? b.elastic.hours[22].activeInstances)
  })
}

test('default is Medium and invalid profiles are rejected', () => {
  const workload = { hourlyRequestsPerSecond: curve(150) }
  assert.equal(result(simulateWorkload(workload)).vm.name, 'Medium')
  assert.equal(simulateWorkload(workload, 'Unknown').status, 'invalid')
})

test('changing profile recalculates both strategies using official rates', () => {
  const results = VM_PROFILES.map((profile) => run(curve(150), profile.name))
  assert.deepEqual(results.map((r) => r.fixed.hours[0].activeInstances), [3, 2, 1])
  assert.deepEqual(results.map((r) => r.elastic.hours[1].activeInstances), [3, 2, 1])
  for (const r of results) {
    const official = CLOUDWISE_RATE_CARD.iaas.find((p) => p.name === r.vm.name)
    assert.deepEqual(r.vm, official)
    for (const strategy of [r.fixed, r.elastic]) {
      for (const hour of strategy.hours) assert.equal(hour.computeCost, hour.activeInstances * official.ratePerHour)
    }
  }
})

test('A–C zero, low demand and target threshold', () => {
  const zero = runWithVm(curve(0))
  assert.equal(zero.elastic.instanceHours, 24)
  assert.equal(zero.elastic.breachCount, 0)
  assert.equal(runWithVm(curve(60)).elastic.computeCost, 96)
  const traffic = curve(69.9)
  traffic[1] = 70.1
  const r = runWithVm(traffic)
  assert.equal(r.elastic.hours[0].requiredInstances, 1)
  assert.equal(r.elastic.hours[1].requiredInstances, 2)
  assert.equal(r.elastic.hours[1].activeInstances, 1)
  assert.equal(r.elastic.hours[2].activeInstances, 2)
  assert.equal(r.elastic.breachCount, 0)
})

test('D–G physical breaches, delayed spike, scale-down and fixed capacity', () => {
  const traffic = curve(0)
  traffic[3] = 250
  traffic[4] = 250
  const r = runWithVm(traffic)
  assert.deepEqual(r.elastic.hours[3].breach,
    { hour: 3, label: '03:00', demandRps: 250, capacityRps: 100, shortfallRps: 150 })
  assert.equal(r.elastic.hours[3].activeInstances, 1)
  assert.equal(r.elastic.hours[4].activeInstances, 4)
  assert.equal(r.elastic.hours[5].activeInstances, 4)
  assert.equal(r.elastic.hours[6].activeInstances, 1)
  assert(r.fixed.hours.every((h) => h.capacityRps >= h.incomingRps))
  assert.equal(r.fixed.breachCount, 0)
})

test('H–J comparisons reconcile and negative savings remain negative', () => {
  const traffic = curve(20)
  traffic[12] = 200
  const r = runWithVm(traffic)
  assert.equal(r.fixed.instanceHours, 72)
  assert.equal(r.elastic.instanceHours, 26)
  assert.equal(r.fixed.computeCost, 288)
  assert.equal(r.elastic.computeCost, 104)
  assert.equal(r.comparison.costDifference, 184)
  assert.equal(r.comparison.savingsPercent, 184 / 288 * 100)
  const negative = compareStrategies(r.fixed, { ...r.elastic, computeCost: 300 })
  assert.equal(negative.costDifference, -12)
  assert(negative.savingsPercent < 0)
})

test('K–M validates inputs, limits extreme counts and emits 24 hours', () => {
  for (const traffic of [[], Array(24), curve(-1), curve(NaN), curve(Infinity), curve(1).concat(1), curve(1e300)]) {
    assert.equal(simulateElasticity(traffic, small).status, 'invalid')
  }
  for (const vm of [null, { ...small, capacityRps: 0 }, { ...small, ratePerHour: Infinity }]) {
    assert.equal(simulateElasticity(curve(1), vm).status, 'invalid')
  }
  const r = runWithVm(curve(1e8))
  assert(Number.isSafeInteger(r.fixed.instanceHours))
  assert.equal(r.fixed.hours.length, 24)
  assert.equal(r.elastic.hours.length, 24)
})

test('N–Q preserves input and reconciles breaches, costs and summaries', () => {
  const traffic = Object.freeze(Array.from({ length: 24 }, (_, i) => (i * 137) % 501))
  const r = runWithVm(traffic)
  for (const strategy of [r.fixed, r.elastic]) {
    for (const h of strategy.hours) {
      assert(h.activeInstances >= 1)
      assert.equal(Boolean(h.breach), h.incomingRps > h.capacityRps)
      assert.equal(h.shortfallRps, Math.max(0, h.incomingRps - h.capacityRps))
      assert.equal(h.computeCost, h.activeInstances * small.ratePerHour)
    }
    for (const [total, field] of [['instanceHours', 'activeInstances'], ['computeCost', 'computeCost'],
      ['overProvisionedInstanceHours', 'overProvisionedInstances']]) {
      assert.equal(strategy[total], strategy.hours.reduce((sum, h) => sum + h[field], 0))
    }
    assert.equal(strategy.breachCount, strategy.hours.filter((h) => h.breach).length)
    assert.equal(strategy.breachHours, strategy.breachCount)
  }
})
