import type { WorkloadFormValues } from '@/lib/workload'
import type { AlternativeId, Level } from './types'
import { recommendationTraffic } from './traffic'

export type ScoreEffect = {
  points: number
  reason: string
  fields: string[]
  satisfies?: string
  cannotSatisfy?: string
}

export type ScoredAlternative = {
  id: AlternativeId
  name: string
  baseScore: number
  operationalComplexity: Level
  scalability: string
  infrastructureControl: string
  effects: ScoreEffect[]
}

const isCustomBuild = (workload: WorkloadFormValues) => workload.category !== 'Internal tool'
const highDemand = (workload: WorkloadFormValues) =>
  workload.peakConcurrentUsers >= 10_000 || Math.max(...workload.hourlyRequestsPerSecond) >= 1_000
const veryHighDemand = (workload: WorkloadFormValues) =>
  workload.peakConcurrentUsers >= 50_000 || Math.max(...workload.hourlyRequestsPerSecond) >= 5_000
const highDailyReach = (workload: WorkloadFormValues) => workload.dailyActiveUsers >= 50_000
const highAverageRate = (workload: WorkloadFormValues) => recommendationTraffic(workload).average >= 500
const longProcessingTime = (workload: WorkloadFormValues) => workload.averageProcessingMs >= 500
const largeFootprint = (workload: WorkloadFormValues) => workload.cpuCores >= 32 || workload.ramGb >= 128
const substantialData = (workload: WorkloadFormValues) => workload.storageGb >= 10_000 || workload.monthlyOutboundGb >= 10_000

export function serviceModelDecisions(workload: WorkloadFormValues): ScoredAlternative[] {
  const custom = isCustomBuild(workload)
  const high = highDemand(workload)
  const veryHigh = veryHighDemand(workload)
  const large = largeFootprint(workload)
  const dataHeavy = substantialData(workload)

  const models: ScoredAlternative[] = [
    {
      id: 'iaas', name: 'IaaS', baseScore: 50, operationalComplexity: 'High',
      scalability: 'High when capacity, autoscaling, and resilience are designed and operated by the team.',
      infrastructureControl: 'High: control over operating system, runtime, and virtual infrastructure.', effects: [],
    },
    {
      id: 'paas', name: 'PaaS', baseScore: 50, operationalComplexity: 'Moderate',
      scalability: 'High for supported runtimes; platform limits and quotas must be checked.',
      infrastructureControl: 'Moderate: application and runtime settings, with limited host-level control.', effects: [],
    },
    {
      id: 'saas', name: 'SaaS', baseScore: 50, operationalComplexity: 'Low',
      scalability: 'Handled by the software provider, subject to product plans and service limits.',
      infrastructureControl: 'Low: configure and use a finished product; do not administer its hosting stack.', effects: [],
    },
  ]

  const add = (id: AlternativeId, points: number, reason: string, fields: string[], extra: Pick<ScoreEffect, 'satisfies' | 'cannotSatisfy'> = {}) => {
    const model = models.find((item) => item.id === id)
    model?.effects.push({ points, reason, fields, ...extra })
  }

  if (custom) {
    add('iaas', 9, 'The category describes a custom application or processing workload that can be deployed on managed virtual infrastructure.', ['category'], { satisfies: 'Host the existing custom application.' })
    add('paas', 15, 'The category is a common fit for deploying a custom application on a managed application platform.', ['category'], { satisfies: 'Host the existing custom application on a supported runtime.' })
  } else {
    // The category alone cannot establish that a suitable product exists.
  }

  if (high) {
    add('iaas', 8, 'The measured peak suggests meaningful capacity planning and autoscaling needs.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'], { satisfies: 'Scale capacity with demand when autoscaling is configured.' })
    add('paas', 10, 'The measured peak favors a platform that can scale application instances with less host management.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'], { satisfies: 'Use managed scaling where the chosen platform supports this workload.' })
    add('saas', -8, 'A ready-made product may not expose service limits or capacity controls that match this workload profile.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'])
  }
  if (veryHigh) {
    add('iaas', 4, 'Very high peak demand rewards direct capacity and network tuning control.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'])
    add('paas', 5, 'Very high demand can suit managed scaling, subject to verified quotas and runtime limits.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'])
  }
  if (highDailyReach(workload)) {
    add('iaas', 3, 'A large daily user population favors an architecture that can be explicitly sized and monitored.', ['dailyActiveUsers'])
    add('paas', 4, 'A large daily user population favors managed application scaling where the platform supports it.', ['dailyActiveUsers'])
    add('saas', -2, 'A large user population makes product seat, throughput, and plan limits important to verify.', ['dailyActiveUsers'])
  }
  if (highAverageRate(workload)) {
    add('iaas', 4, 'The hourly curve indicates sustained demand requiring a deliberate capacity baseline.', ['hourlyRequestsPerSecond'])
    add('paas', 5, 'The hourly curve indicates sustained demand that may benefit from managed scaling, subject to quotas.', ['hourlyRequestsPerSecond'])
    add('saas', -3, 'A ready-made product may not expose capacity controls for this sustained request rate.', ['hourlyRequestsPerSecond'])
  }
  if (longProcessingTime(workload)) {
    add('iaas', 4, 'Longer request processing increases concurrent resource occupancy and favors explicit sizing.', ['averageProcessingMs'])
    add('paas', 4, 'Longer request processing increases concurrent resource occupancy; verify worker and execution limits.', ['averageProcessingMs'])
    add('saas', -3, 'A SaaS product may not expose execution or worker controls for long-running requests.', ['averageProcessingMs'])
  }
  if (large) {
    add('iaas', 12, 'The requested CPU or memory footprint can require host-level sizing and tuning.', ['cpuCores', 'ramGb'], { satisfies: 'Set explicit compute and memory capacity.' })
    add('paas', -7, 'The requested CPU or memory footprint may exceed convenient platform tiers or quotas.', ['cpuCores', 'ramGb'], { cannotSatisfy: 'Guarantee the requested footprint without checking platform quotas.' })
    add('saas', -14, 'A SaaS product does not provide direct allocation of the requested CPU and memory.', ['cpuCores', 'ramGb'], { cannotSatisfy: 'Control CPU and memory allocation for this application.' })
  }
  if (dataHeavy) {
    add('iaas', 5, 'Large storage or outbound-transfer requirements benefit from selecting and tuning the underlying services.', ['storageGb', 'monthlyOutboundGb'])
    add('paas', 2, 'Managed data services may fit, but included storage, transfer quotas, and overage pricing need checking.', ['storageGb', 'monthlyOutboundGb'])
    add('saas', -6, 'The storage and transfer profile may not map to a ready-made product’s included limits.', ['storageGb', 'monthlyOutboundGb'])
  }
  if (workload.osControl === 'required') {
    add('iaas', 20, 'Required OS-level control aligns directly with infrastructure you administer.', ['osControl'], { satisfies: 'Choose the operating system, runtime, and host image.' })
    add('paas', -18, 'Most PaaS offerings abstract the host OS, conflicting with required host-image control.', ['osControl'], { cannotSatisfy: 'Guarantee host OS and image selection.' })
    add('saas', -32, 'A SaaS customer does not control the provider’s operating system or host image.', ['osControl'], { cannotSatisfy: 'Choose the operating system, runtime, or host image.' })
  } else if (workload.osControl === 'preferred') {
    add('iaas', 8, 'Preferred OS-level control is available with infrastructure administration.', ['osControl'])
    add('paas', -4, 'PaaS usually trades host control for managed operations.', ['osControl'])
    add('saas', -12, 'SaaS offers little control over the provider’s OS and runtime.', ['osControl'])
  }

  if (workload.dataSensitivity === 'restricted') {
    add('iaas', 4, 'Restricted data calls for careful control over access, encryption, and placement.', ['dataSensitivity'])
    add('paas', -7, 'Restricted data requires provider, service, and control validation before using a managed platform.', ['dataSensitivity'])
    add('saas', -15, 'Restricted data requires product-specific security, residency, and contractual review.', ['dataSensitivity'])
  } else if (workload.dataSensitivity === 'confidential') {
    add('iaas', 2, 'Confidential data increases the value of configurable access and network controls.', ['dataSensitivity'])
    add('paas', -2, 'Managed platform controls and data handling need validation for confidential data.', ['dataSensitivity'])
    add('saas', -6, 'The SaaS product’s security and data handling must be reviewed for confidential data.', ['dataSensitivity'])
  }
  if (workload.availability === '99.99') {
    add('iaas', -4, 'A 99.99% target requires the team to engineer and operate redundancy and recovery.', ['availability'])
    add('paas', 3, 'Managed availability features can reduce operational work, but the chosen service SLO must be verified.', ['availability'])
    add('saas', 1, 'A SaaS provider may offer high availability, but its contractual SLO is unknown here.', ['availability'])
  }

  // Budget is displayed as context until a cost estimate can establish affordability.
  return models
}

export function deploymentModelDecisions(workload: WorkloadFormValues): ScoredAlternative[] {
  const high = highDemand(workload)
  const veryHigh = veryHighDemand(workload)
  const models: ScoredAlternative[] = [
    { id: 'public-cloud', name: 'Public Cloud', baseScore: 50, operationalComplexity: 'Moderate', scalability: 'High potential capacity and geographic reach; quotas and architecture still apply.', infrastructureControl: 'Moderate to high, depending on service choices.', effects: [] },
    { id: 'private-cloud', name: 'Private Cloud', baseScore: 50, operationalComplexity: 'High', scalability: 'Bounded by owned or dedicated capacity and the organization’s ability to expand it.', infrastructureControl: 'High: dedicated environment and greater placement control.', effects: [] },
    { id: 'hybrid-cloud', name: 'Hybrid Cloud', baseScore: 50, operationalComplexity: 'High', scalability: 'Can combine local systems with public capacity, subject to integration and data boundaries.', infrastructureControl: 'High for retained local systems; variable for public services.', effects: [] },
    { id: 'community-cloud', name: 'Community Cloud', baseScore: 50, operationalComplexity: 'High', scalability: 'Shared capacity depends on the community provider and governance model.', infrastructureControl: 'Shared governance; control depends on the community arrangement.', effects: [] },
  ]
  const add = (id: AlternativeId, points: number, reason: string, fields: string[], extra: Pick<ScoreEffect, 'satisfies' | 'cannotSatisfy'> = {}) => {
    models.find((item) => item.id === id)?.effects.push({ points, reason, fields, ...extra })
  }

  if (workload.dataSensitivity === 'confidential') {
    add('public-cloud', -7, 'Confidential data needs service-specific access, encryption, and contractual review.', ['dataSensitivity'])
    add('private-cloud', 12, 'Dedicated placement can provide stronger organizational control for confidential data.', ['dataSensitivity'])
    add('hybrid-cloud', 10, 'Sensitive data may stay in a controlled environment while less sensitive services use public capacity.', ['dataSensitivity'])
    add('community-cloud', 8, 'A shared environment can align to common controls if this organization qualifies and the controls are verified.', ['dataSensitivity'])
  } else if (workload.dataSensitivity === 'restricted') {
    add('public-cloud', -20, 'Restricted data creates strict provider, legal, and placement requirements that are not specified.', ['dataSensitivity'])
    add('private-cloud', 20, 'A dedicated environment offers stronger placement and control options, subject to verified operations.', ['dataSensitivity'])
    add('hybrid-cloud', 15, 'Hybrid placement can keep restricted data local while using public capacity only for permitted components.', ['dataSensitivity'])
    add('community-cloud', 8, 'Community controls may help, but the qualifying organization and actual safeguards are unknown.', ['dataSensitivity'])
  }

  if (workload.campusDataResidency) {
    add('public-cloud', -55, 'Campus residency cannot be confirmed from this profile; public cloud only qualifies if an approved campus-local deployment is verified.', ['campusDataResidency'], { cannotSatisfy: 'Guarantee campus-only data residency without a verified campus-local provider and configuration.' })
    add('private-cloud', 28, 'A campus-operated private environment could meet this requirement if the data stays inside the campus boundary.', ['campusDataResidency'], { satisfies: 'Potentially keep data within campus when the private environment is campus-hosted and verified.', cannotSatisfy: 'Guarantee residency from the private-cloud label alone; campus hosting and every data path remain unverified.' })
    add('hybrid-cloud', 22, 'Hybrid can retain data-bearing components on campus, but data flows and backups must also remain in-boundary.', ['campusDataResidency'], { satisfies: 'Potentially keep designated data components on campus when all data paths are verified.', cannotSatisfy: 'Guarantee residency from the hybrid-cloud label alone; campus placement and every data path remain unverified.' })
    add('community-cloud', 8, 'A community provider qualifies only if its actual deployment is campus-local and its governance permits this data.', ['campusDataResidency'], { cannotSatisfy: 'Guarantee campus-only residency without provider placement evidence.' })
  }

  if (workload.osControl === 'required') {
    add('private-cloud', 7, 'Required host control favors an environment with direct infrastructure administration.', ['osControl'])
    add('hybrid-cloud', 5, 'Hybrid retains host control for components deployed to the private side.', ['osControl'])
    add('public-cloud', 3, 'Public cloud can provide host control on IaaS services; managed services may not.', ['osControl'])
    add('community-cloud', 2, 'Host control depends on the community provider’s operating model.', ['osControl'])
  }
  if (high) {
    add('public-cloud', 12, 'The peak profile favors access to elastic capacity, subject to quota and architecture checks.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'])
    add('hybrid-cloud', 8, 'Public capacity can absorb peaks while stable or sensitive components remain local.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'])
    add('private-cloud', -5, 'A private environment must have enough installed or reserved capacity for the measured peak.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'])
  }
  if (veryHigh) {
    add('public-cloud', 5, 'Very high peaks increase the value of broad, on-demand capacity.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'])
    add('hybrid-cloud', 4, 'A hybrid design may burst to public capacity if network, licensing, and data constraints allow it.', ['peakConcurrentUsers', 'hourlyRequestsPerSecond'])
  }
  if (highDailyReach(workload)) {
    add('public-cloud', 3, 'A large daily population can benefit from broad service reach and elastic capacity.', ['dailyActiveUsers'])
    add('hybrid-cloud', 2, 'A large user population can use public reach while selected systems remain local.', ['dailyActiveUsers'])
  }
  if (highAverageRate(workload)) {
    add('public-cloud', 4, 'The hourly curve indicates sustained demand that favors access to scalable capacity, subject to quotas.', ['hourlyRequestsPerSecond'])
    add('hybrid-cloud', 3, 'Public capacity can carry sustained load if data flows and integration permit it.', ['hourlyRequestsPerSecond'])
  }
  if (longProcessingTime(workload)) {
    add('public-cloud', 3, 'Long request processing raises concurrent resource occupancy and benefits from elastic capacity.', ['averageProcessingMs'])
    add('hybrid-cloud', 2, 'Long requests can use public capacity if integration and data boundaries allow it.', ['averageProcessingMs'])
  }

  // CPU, memory, storage and transfer do not distinguish deployment ownership
  // without an inventory or provider limits. They remain sizing inputs.
  return models
}
