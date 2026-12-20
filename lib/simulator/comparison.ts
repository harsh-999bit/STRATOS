import type { StrategyResult } from './types'

export function summarizeHours(hours: StrategyResult['hours']): StrategyResult {
  const breaches = hours.flatMap((hour) => hour.breach ? [hour.breach] : [])
  return {
    hours,
    instanceHours: hours.reduce((sum, hour) => sum + hour.activeInstances, 0),
    computeCost: hours.reduce((sum, hour) => sum + hour.computeCost, 0),
    breachCount: breaches.length,
    breachHours: breaches.length,
    overProvisionedInstanceHours: hours.reduce((sum, hour) => sum + hour.overProvisionedInstances, 0),
    breaches,
    actions: hours.flatMap((hour) => hour.action ? [{ triggeredHour: hour.hour, action: hour.action }] : []),
  }
}

export function compareStrategies(fixed: StrategyResult, elastic: StrategyResult) {
  const costDifference = fixed.computeCost - elastic.computeCost
  return {
    costDifference,
    savingsPercent: fixed.computeCost === 0 ? null : costDifference / fixed.computeCost * 100,
    instanceHourDifference: fixed.instanceHours - elastic.instanceHours,
    wasteDifference: fixed.overProvisionedInstanceHours - elastic.overProvisionedInstanceHours,
  }
}
