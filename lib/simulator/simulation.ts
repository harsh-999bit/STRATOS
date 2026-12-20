import type { WorkloadFormValues } from '@/lib/workload'
import { compareStrategies, summarizeHours } from './comparison'
import { DEFAULT_VM_PROFILE, getVmProfile, type VmProfileName } from './profiles'
import { nextScalingAction, requiredInstances } from './scaling'
import type { ScalingAction, SimulationHour, SimulationOutcome, VmProfile } from './types'

const validTraffic = (value: unknown): value is number[] =>
  Array.isArray(value) && value.length === 24 &&
  Array.from(value).every((hour) => typeof hour === 'number' && Number.isFinite(hour) && hour >= 0)

function validVm(value: unknown): value is VmProfile {
  if (typeof value !== 'object' || value === null) return false
  const vm = value as Partial<VmProfile>
  return typeof vm.name === 'string' && vm.name.length > 0 &&
    typeof vm.capacityRps === 'number' && Number.isFinite(vm.capacityRps) && vm.capacityRps > 0 &&
    typeof vm.ratePerHour === 'number' && Number.isFinite(vm.ratePerHour) && vm.ratePerHour > 0
}

function makeHour(
  hour: number, incomingRps: number, required: number, active: number, vm: VmProfile, action: ScalingAction | null,
): SimulationHour {
  const label = `${String(hour).padStart(2, '0')}:00`
  const capacityRps = active * vm.capacityRps
  const shortfallRps = Math.max(0, incomingRps - capacityRps)
  return {
    hour, label, incomingRps, requiredInstances: required, activeInstances: active, capacityRps,
    utilizationPercent: incomingRps / capacityRps * 100,
    computeCost: active * vm.ratePerHour,
    overProvisionedInstances: Math.max(0, active - required),
    action, shortfallRps,
    breach: shortfallRps > 0 ? { hour, label, demandRps: incomingRps, capacityRps, shortfallRps } : null,
  }
}

export function simulateElasticity(traffic: unknown, vm: unknown): SimulationOutcome {
  if (!validTraffic(traffic)) return { status: 'invalid', errors: ['Provide exactly 24 finite, nonnegative hourly request rates.'] }
  if (!validVm(vm)) return { status: 'invalid', errors: ['Provide a positive, finite VM capacity and hourly rate.'] }
  const required = traffic.map((demand) => requiredInstances(demand, vm.capacityRps))
  const peakRequiredInstances = Math.max(...required)
  // Keep counts, aggregate instance-hours and monetary totals representable.
  if (required.some((count) => !Number.isSafeInteger(count)) ||
    !Number.isSafeInteger(peakRequiredInstances * 24) ||
    !Number.isFinite(peakRequiredInstances * vm.capacityRps) ||
    !Number.isFinite(peakRequiredInstances * vm.ratePerHour * 24) ||
    peakRequiredInstances * vm.ratePerHour * 24 > Number.MAX_SAFE_INTEGER) {
    return { status: 'invalid', errors: ['Demand exceeds the supported instance or cost calculation range.'] }
  }

  const fixedHours = traffic.map((demand, hour) =>
    makeHour(hour, demand, required[hour], peakRequiredInstances, vm, null))
  const elasticHours: SimulationHour[] = []
  let active = 1
  for (let hour = 0; hour < 24; hour += 1) {
    const action = nextScalingAction(active, required[hour], hour)
    elasticHours.push(makeHour(hour, traffic[hour], required[hour], active, vm, action))
    // The decision becomes active only at the beginning of the following hour.
    if (action) active = action.to
  }
  const fixed = summarizeHours(fixedHours)
  const elastic = summarizeHours(elasticHours)
  return {
    status: 'ready',
    result: {
      vm: { ...vm }, peakDemand: Math.max(...traffic), peakRequiredInstances,
      fixed, elastic, comparison: compareStrategies(fixed, elastic),
    },
  }
}

export function simulateWorkload(workload: WorkloadFormValues, profile: VmProfileName = DEFAULT_VM_PROFILE): SimulationOutcome {
  const vm = getVmProfile(profile)
  if (!vm) return { status: 'invalid', errors: ['Select a supported CloudWise VM profile.'] }
  return simulateElasticity(workload.hourlyRequestsPerSecond, vm)
}
