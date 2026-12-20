import { profileStats, type WorkloadFormValues } from '@/lib/workload'
import { deploymentModelDecisions, serviceModelDecisions } from './decision-rules'
import { explainAlternatives } from './explanations'
import type { Recommendation, RecommendationAssessment } from './types'
import { validateRecommendationWorkload } from './validation'
import { recommendationTraffic } from './traffic'

const sortByScore = (items: Recommendation[]) => items.slice().sort((left, right) => right.score - left.score)
const bestCompatible = (items: Recommendation[]) => {
  const eligible = items.filter((item) => item.compatibilityStatus === 'compatible')
  return eligible.filter((item) => item.score === eligible[0]?.score)
}

export function assessWorkload(input: unknown): RecommendationAssessment {
  const checked = validateRecommendationWorkload(input)
  if (!checked.ok) return checked.result

  const workload = checked.workload
  const serviceModels = sortByScore(explainAlternatives(workload, serviceModelDecisions(workload)))
  const deploymentModels = sortByScore(explainAlternatives(workload, deploymentModelDecisions(workload)))
  const traffic = recommendationTraffic(workload)

  return {
    status: 'ready',
    workload,
    traffic,
    assumptions: [
      'Peak and sustained request rates use the 24 hourly values. The sustained rate is their arithmetic mean.',
      'CPU, memory, storage and transfer require offering-specific capacity and pricing information to distinguish deployment models.',
      'Budget is context for a future cost estimate. No budget amount changes a suitability score or verifies affordability.',
      'Scores are heuristic comparisons. A score of 100 does not establish measured capacity or guaranteed suitability.',
      'No provider, region, runtime, legal jurisdiction, security certification, or price catalog was supplied; this is a model-level fit assessment, not a provider quote or compliance finding.',
      'The community-cloud score assumes only the general shared-governance model; no eligible community provider or organization requirement was identified.',
      ...(workload.campusDataResidency ? ['Campus residency is not guaranteed by a cloud model label. Private or hybrid only score well if campus hosting and every data path are verified.'] : []),
      ...(workload.dataSensitivity === 'restricted' || workload.dataSensitivity === 'confidential' ? ['Sensitive-data recommendations require security, privacy, contractual, and placement review before adoption.'] : []),
    ],
    serviceModels,
    deploymentModels,
    bestServiceModels: bestCompatible(serviceModels),
    bestDeploymentModels: bestCompatible(deploymentModels),
  }
}

export function peakRequestsPerSecond(workload: WorkloadFormValues): number {
  return profileStats(workload.hourlyRequestsPerSecond).peak
}
