export { simulateElasticity, simulateWorkload } from './simulation'
export { DEFAULT_VM_PROFILE, VM_PROFILES, getVmProfile, type VmProfileName } from './profiles'
export { TARGET_UTILIZATION, MIN_INSTANCES } from './scaling'
export { compareStrategies, summarizeHours } from './comparison'
export type {
  VmProfile, ScalingAction, SlaBreach, SimulationHour, StrategyResult, SimulationResult, SimulationOutcome,
} from './types'
