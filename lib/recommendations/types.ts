import type { SavedWorkload } from '@/lib/workload'

export type AlternativeId =
  | 'iaas'
  | 'paas'
  | 'saas'
  | 'public-cloud'
  | 'private-cloud'
  | 'hybrid-cloud'
  | 'community-cloud'

export type Suitability = 'Strong fit' | 'Conditional fit' | 'Limited fit' | 'Incompatible'
export type Level = 'Low' | 'Moderate' | 'High'
export type Compatibility = 'compatible' | 'conditional' | 'incompatible'

export type Recommendation = {
  id: AlternativeId
  name: string
  baselineScore: number
  rawScore: number
  score: number
  compatibilityStatus: Compatibility
  compatibilityReasons: string[]
  suitability: Suitability
  compatibility: string
  operationalComplexity: Level
  scalability: string
  infrastructureControl: string
  costConsideration: string
  benefits: string[]
  limitations: string[]
  supportingReasons: string[]
  reducingReasons: string[]
  influencedFields: string[]
  satisfies: string[]
  cannotSatisfy: string[]
  compromises: string[]
  changesWhen: string[]
}

export type RecommendationAssessment =
  | { status: 'invalid'; errors: string[] }
  | {
      status: 'ready'
      workload: SavedWorkload
      assumptions: string[]
      traffic: { average: number; peak: number; declared: number; differs: boolean }
      serviceModels: Recommendation[]
      deploymentModels: Recommendation[]
      bestServiceModels: Recommendation[]
      bestDeploymentModels: Recommendation[]
    }
