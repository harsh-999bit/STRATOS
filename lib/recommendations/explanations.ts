import type { WorkloadFormValues } from '@/lib/workload'
import type { Recommendation } from './types'
import type { ScoredAlternative } from './decision-rules'
import { assessCompatibility } from './compatibility'

const serviceDetails: Record<string, { benefits: string[]; limitations: string[]; compromises: string[]; changesWhen: string[]; cost: string }> = {
  iaas: {
    benefits: ['Run the existing application with broad OS, runtime, and network choices.', 'Tune compute and storage for unusual resource requirements.'],
    limitations: ['The team owns more patching, scaling design, resilience, and capacity operations.'],
    compromises: ['More control means more operational responsibility and a need to plan redundancy.'],
    changesWhen: ['A managed platform supports the runtime and the team wants to reduce host operations.', 'The application requires host-level features or custom images.'],
    cost: 'No provider price catalog or region was supplied. Compare compute, storage, transfer, licensing, and operations against the stated budget before selecting.'
  },
  paas: {
    benefits: ['Reduces routine host management while keeping focus on application deployment.', 'Can scale supported runtimes without the team administering every machine.'],
    limitations: ['Runtime, network, storage, and scaling quotas can constrain workload shape.', 'Host OS access is limited or unavailable.'],
    compromises: ['Trade host-level control and portability for managed operations and platform conventions.'],
    changesWhen: ['Required OS control conflicts with the selected service.', 'Measured usage exceeds platform quotas or a runtime is unsupported.'],
    cost: 'Managed platform pricing and overages are unknown. Validate request, compute, storage, and outbound-transfer charges against the stated budget.'
  },
  saas: {
    benefits: ['Lowest infrastructure operating burden when an existing product meets the business need.', 'Provider operates the underlying application and its capacity.'],
    limitations: ['SaaS adopts finished software; it does not host this custom workload as a general-purpose VM.', 'Product controls, data handling, service limits, and availability terms vary.'],
    compromises: ['Replace or reshape the current application around a vendor product; give up control over its implementation.'],
    changesWhen: ['A specific SaaS product is identified and its features, security, limits, and data terms satisfy the need.', 'The workload must be deployed as custom software.'],
    cost: 'No suitable product or pricing plan was identified. Compare subscription, seat, usage, and integration costs with the budget.'
  },
}

const deploymentDetails: Record<string, { benefits: string[]; limitations: string[]; compromises: string[]; changesWhen: string[]; cost: string }> = {
  'public-cloud': {
    benefits: ['Broad service choice and access to elastic capacity.', 'Avoids purchasing and operating all underlying infrastructure.'],
    limitations: ['Data residency, provider controls, quotas, and service terms must be verified for the chosen region and service.'],
    compromises: ['Accept provider dependency and configuration responsibility in exchange for reach and flexible capacity.'],
    changesWhen: ['A verified provider and configuration meet campus or restricted-data requirements.', 'Demand is predictable and dedicated capacity economics become compelling.'],
    cost: 'Consumption pricing can start without dedicated capacity, but no provider, region, or usage price was supplied; budget fit is unverified.'
  },
  'private-cloud': {
    benefits: ['Greater placement and infrastructure control.', 'Can support campus residency when the environment and every data path are campus-hosted and verified.'],
    limitations: ['Capacity is bounded by installed or dedicated resources; the organization operates or contracts for the platform.'],
    compromises: ['Trade service breadth and easy expansion for control, isolation, and local governance.'],
    changesWhen: ['Campus hosting cannot be verified or the organization cannot operate dedicated infrastructure.', 'Demand grows beyond planned private capacity.'],
    cost: 'Dedicated capacity, facilities, staffing, and support can add fixed cost. No quote or current capacity data was supplied.'
  },
  'hybrid-cloud': {
    benefits: ['Can keep selected data-bearing components local and use public capacity for permitted components.', 'Provides a path to burst capacity if network and application design allow it.'],
    limitations: ['Requires integration, identity, observability, data-flow, and recovery design across environments.'],
    compromises: ['Retain local control for selected components while accepting more operational complexity and network dependencies.'],
    changesWhen: ['Data flows or backups leave a required campus boundary.', 'The organization has no local environment to retain or no integration capacity.'],
    cost: 'Combines local operating costs with public usage and integration costs. No budget breakdown or provider rates were supplied.'
  },
  'community-cloud': {
    benefits: ['May align shared governance and controls for organizations with common requirements.'],
    limitations: ['Eligibility, governance, location, capacity, and security controls depend on a specific community provider not identified here.'],
    compromises: ['Share governance and capacity with eligible organizations; accept provider-specific boundaries.'],
    changesWhen: ['A qualifying community provider is identified and its placement, controls, and service levels are verified.', 'No common governance or eligibility exists.'],
    cost: 'Community pricing and operating responsibilities are unknown; validate a provider quote and eligibility.'
  },
}

export function explainAlternatives(workload: WorkloadFormValues, models: ScoredAlternative[]): Recommendation[] {
  return models.map((model) => {
    const rawScore = model.baseScore + model.effects.reduce((sum, effect) => sum + effect.points, 0)
    const score = Math.max(0, Math.min(100, rawScore))
    const compatibility = assessCompatibility(model.id, workload)
    const details = (model.id in serviceDetails ? serviceDetails : deploymentDetails)[model.id]
    const positive = model.effects.filter((effect) => effect.points > 0)
    const negative = model.effects.filter((effect) => effect.points < 0)
    const satisfies = [...new Set(model.effects.flatMap((effect) => effect.satisfies ? [effect.satisfies] : []))]
    const cannotSatisfy = [...new Set(model.effects.flatMap((effect) => effect.cannotSatisfy ? [effect.cannotSatisfy] : []))]
    const influencedFields = [...new Set(model.effects.flatMap((effect) => effect.fields))]
    const highSensitive = workload.dataSensitivity === 'restricted' || workload.dataSensitivity === 'confidential'
    const isDeploymentAlternative = ['public-cloud', 'private-cloud', 'hybrid-cloud', 'community-cloud'].includes(model.id)
    const residencyNeedsVerification = isDeploymentAlternative && workload.campusDataResidency
    const suitability = compatibility.status === 'incompatible' ? 'Incompatible' : score >= 75 && compatibility.status === 'compatible' && cannotSatisfy.length === 0 && !residencyNeedsVerification
      ? 'Strong fit'
      : score >= 50 ? 'Conditional fit' : 'Limited fit'

    return {
      id: model.id,
      name: model.name,
      baselineScore: model.baseScore,
      rawScore,
      score,
      compatibilityStatus: compatibility.status,
      compatibilityReasons: compatibility.reasons,
      suitability,
      compatibility: compatibility.reasons.join(' '),
      operationalComplexity: model.operationalComplexity,
      scalability: model.scalability,
      infrastructureControl: model.infrastructureControl,
      costConsideration: `${workload.monthlyBudgetInr === 0 ? 'No monthly budget is assigned.' : `Monthly budget is ₹${workload.monthlyBudgetInr.toLocaleString('en-IN')}.`} Affordability is unverified until costs are calculated. ${details.cost}`,
      benefits: details.benefits,
      limitations: details.limitations,
      supportingReasons: positive.map((effect) => `${effect.reason} (+${effect.points})`),
      reducingReasons: negative.map((effect) => `${effect.reason} (${effect.points})`),
      influencedFields,
      satisfies: satisfies.length ? satisfies : ['No specific requirement is confirmed by the scoring rules; verify the chosen service configuration.'],
      cannotSatisfy: cannotSatisfy.length ? cannotSatisfy : ['No requirement is marked impossible from profile fields alone; provider terms, configuration, and architecture still need validation.'],
      compromises: [...details.compromises, ...(highSensitive ? ['Complete security, privacy, and contractual review before placing sensitive data.'] : [])],
      changesWhen: details.changesWhen,
    }
  })
}
