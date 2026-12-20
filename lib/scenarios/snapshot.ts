import { costInputFromWorkload, estimateCosts, type ResourcePricing } from '@/lib/costs'
import { assessWorkload } from '@/lib/recommendations'
import { getVmProfile, simulateWorkload, type VmProfileName } from '@/lib/simulator'
import { WORKLOAD_FIELD_ORDER } from '@/lib/workload'
import type { ScenarioCostSettings, ScenarioSnapshot } from './types'

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const pricing = (value: unknown): value is ResourcePricing =>
  value === 'unknown' || value === 'rate-card' || value === 'not-separately-billed'

function settingsFrom(value: unknown): ScenarioCostSettings | null {
  if (!record(value) || !record(value.resourceAssumptions)) return null
  const { saas, onPrem } = value.resourceAssumptions
  const valid = (item: unknown): item is { storage: ResourcePricing; transfer: ResourcePricing } =>
    record(item) && pricing(item.storage) && pricing(item.transfer)
  const users = value.saasBillableUsers
  if (!valid(saas) || !valid(onPrem) ||
    !(users === null || (typeof users === 'number' && Number.isSafeInteger(users) && users >= 0 && users <= 1e12))) return null
  return { saasBillableUsers: users, resourceAssumptions: {
    saas: { storage: saas.storage, transfer: saas.transfer },
    onPrem: { storage: onPrem.storage, transfer: onPrem.transfer },
  } }
}

export type SnapshotResult =
  | { ok: true; name: string; snapshot: ScenarioSnapshot }
  | { ok: false; error: string }

/** Recompute all intelligence on the server from the submitted inputs. */
export function createScenarioSnapshot(input: unknown): SnapshotResult {
  if (!record(input) || typeof input.name !== 'string' || !record(input.workload))
    return { ok: false, error: 'Provide a scenario name and workload.' }
  const name = input.name.trim()
  if (name.length < 2 || name.length > 100 || /[\u0000-\u001f]/.test(name))
    return { ok: false, error: 'Enter a scenario name between 2 and 100 printable characters.' }
  const costSettings = settingsFrom(input.costSettings)
  if (!costSettings) return { ok: false, error: 'Check the subscription count and pricing assumptions.' }
  if (input.vmProfile !== null && !getVmProfile(input.vmProfile))
    return { ok: false, error: 'Select a supported VM profile or omit simulation.' }
  const vmProfile = input.vmProfile as VmProfileName | null
  const fields = Object.fromEntries(WORKLOAD_FIELD_ORDER.map((key) => [key, input.workload && (input.workload as Record<string, unknown>)[key]]))
  // Metadata belongs to this snapshot and is independent of browser-local IDs.
  const recommendations = assessWorkload({ ...fields, id: 'scenario-snapshot', createdAt: '', updatedAt: '' })
  if (recommendations.status !== 'ready') return { ok: false, error: 'The workload is invalid. Save a valid workload in Workload Builder first.' }
  const workload = recommendations.workload
  const costInput = costInputFromWorkload(workload, costSettings)
  const costs = costInput ? estimateCosts(costInput) : null
  if (!costs || costs.status !== 'ready' || costs.subscriberError || costs.options.length !== 5)
    return { ok: false, error: 'The cost comparison could not be calculated for this workload.' }
  const simulation = vmProfile === null ? null : simulateWorkload(workload, vmProfile)
  if (simulation && simulation.status !== 'ready') return { ok: false, error: 'The simulation could not be calculated.' }
  return { ok: true, name, snapshot: {
    version: 1, workload, recommendations, costs, costSettings, vmProfile,
    simulation: simulation?.result ?? null,
  } }
}
