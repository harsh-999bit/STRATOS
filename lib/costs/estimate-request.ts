import { validateRecommendationWorkload } from '@/lib/recommendations/validation'
import { estimateCosts } from './calculation'
import { costInputFromWorkload } from './workload-input'
import type { CostInput, ResourcePricing } from './types'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const pricing = (value: unknown): value is ResourcePricing =>
  value === 'unknown' || value === 'rate-card' || value === 'not-separately-billed'

type Assumptions = Pick<CostInput, 'saasBillableUsers' | 'resourceAssumptions'>

function parseAssumptions(value: unknown): Assumptions | null {
  if (value === undefined) return {
    saasBillableUsers: null,
    resourceAssumptions: {
      saas: { storage: 'unknown', transfer: 'unknown' },
      onPrem: { storage: 'unknown', transfer: 'unknown' },
    },
  }
  if (!record(value) || !record(value.resourceAssumptions)) return null
  const { saas, onPrem } = value.resourceAssumptions
  const valid = (item: unknown): item is { storage: ResourcePricing; transfer: ResourcePricing } =>
    record(item) && pricing(item.storage) && pricing(item.transfer)
  const users = value.saasBillableUsers
  if (!valid(saas) || !valid(onPrem) ||
    !(users === null || (typeof users === 'number' && Number.isSafeInteger(users) && users >= 0)))
    return null
  return { saasBillableUsers: users, resourceAssumptions: {
    saas: { storage: saas.storage, transfer: saas.transfer },
    onPrem: { storage: onPrem.storage, transfer: onPrem.transfer },
  } }
}

export type EstimateRequestResult =
  | { ok: true; estimate: Extract<ReturnType<typeof estimateCosts>, { status: 'ready' }> }
  | { ok: false; code: string; message: string; details?: string[] }

/** Accept either a workload directly or { workload, costSettings }. */
export function estimateWorkloadRequest(input: unknown): EstimateRequestResult {
  if (!record(input)) return { ok: false, code: 'INVALID_WORKLOAD', message: 'Provide a workload JSON object.' }
  const workload = 'workload' in input ? input.workload : input
  const checked = validateRecommendationWorkload(workload)
  if (!checked.ok) return {
    ok: false, code: 'INVALID_WORKLOAD', message: 'The workload is incomplete or invalid.', details: checked.result.errors,
  }
  const assumptions = parseAssumptions(input.costSettings)
  if (!assumptions) return { ok: false, code: 'INVALID_COST_SETTINGS', message: 'Provide valid subscription and resource pricing assumptions.' }
  const costInput = costInputFromWorkload(checked.workload, assumptions)
  const estimate = costInput ? estimateCosts(costInput) : null
  if (!estimate || estimate.status === 'invalid') return {
    ok: false, code: 'INVALID_COST_INPUT', message: 'The workload cannot be priced.',
    details: estimate?.errors,
  }
  if (estimate.subscriberError) return {
    ok: false, code: 'INVALID_COST_SETTINGS', message: estimate.subscriberError,
  }
  return { ok: true, estimate }
}
