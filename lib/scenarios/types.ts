import type { CostEstimate, CostInput } from '@/lib/costs'
import type { RecommendationAssessment } from '@/lib/recommendations'
import type { SimulationResult, VmProfileName } from '@/lib/simulator'
import type { SavedWorkload } from '@/lib/workload'

export type ScenarioCostSettings = Pick<CostInput, 'saasBillableUsers' | 'resourceAssumptions'>
export type ScenarioRequest = {
  name: string
  workload: SavedWorkload
  costSettings: ScenarioCostSettings
  vmProfile: VmProfileName | null
}
export type ScenarioSnapshot = {
  version: 1
  workload: SavedWorkload
  recommendations: Extract<RecommendationAssessment, { status: 'ready' }>
  costs: Extract<CostEstimate, { status: 'ready' }>
  simulation: SimulationResult | null
  costSettings: ScenarioCostSettings
  vmProfile: VmProfileName | null
}
export type ScenarioSummary = {
  id: string
  name: string
  createdAt: string
  workloadName: string
  peakRps: number
  serviceModels: string[]
  deploymentModels: string[]
}
export type Scenario = ScenarioSummary & { snapshot: ScenarioSnapshot }
