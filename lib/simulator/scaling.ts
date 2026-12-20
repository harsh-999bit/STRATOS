import type { ScalingAction } from './types'

export const TARGET_UTILIZATION = 0.7
export const MIN_INSTANCES = 1

export function requiredInstances(demand: number, capacity: number): number {
  return Math.max(MIN_INSTANCES, Math.ceil(demand / (capacity * TARGET_UTILIZATION)))
}

/**
 * Decide after observing the current hour. Scale directly to its target for
 * the next hour, including scale-down. No future demand or cooldown is used.
 */
export function nextScalingAction(active: number, required: number, hour: number): ScalingAction | null {
  if (hour >= 23 || required === active) return null
  return { type: required > active ? 'up' : 'down', from: active, to: Math.max(MIN_INSTANCES, required), effectiveHour: hour + 1 }
}
