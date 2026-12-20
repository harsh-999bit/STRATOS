export type VmProfile = { name: string; capacityRps: number; ratePerHour: number }
export type ScalingAction = {
  type: 'up' | 'down'
  from: number
  to: number
  effectiveHour: number
}
export type SlaBreach = { hour: number; label: string; demandRps: number; capacityRps: number; shortfallRps: number }
export type SimulationHour = {
  hour: number
  label: string
  incomingRps: number
  requiredInstances: number
  activeInstances: number
  capacityRps: number
  utilizationPercent: number
  computeCost: number
  overProvisionedInstances: number
  action: ScalingAction | null
  breach: SlaBreach | null
  shortfallRps: number
}
export type StrategyResult = {
  hours: SimulationHour[]
  instanceHours: number
  computeCost: number
  breachCount: number
  breachHours: number
  overProvisionedInstanceHours: number
  breaches: SlaBreach[]
  actions: { triggeredHour: number; action: ScalingAction }[]
}
export type SimulationResult = {
  vm: VmProfile
  peakDemand: number
  peakRequiredInstances: number
  fixed: StrategyResult
  elastic: StrategyResult
  comparison: { costDifference: number; savingsPercent: number | null; instanceHourDifference: number; wasteDifference: number }
}
export type SimulationOutcome =
  | { status: 'invalid'; errors: string[] }
  | { status: 'ready'; result: SimulationResult }
