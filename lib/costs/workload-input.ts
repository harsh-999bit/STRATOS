import type { WorkloadFormValues } from '@/lib/workload'
import type { CostInput } from './types'

export function costInputFromWorkload(
  workload: WorkloadFormValues,
  assumptions: Pick<CostInput, 'saasBillableUsers' | 'resourceAssumptions'>,
): CostInput | null {
  const hours = workload.hourlyRequestsPerSecond
  if (!Array.isArray(hours) || hours.length !== 24 || hours.some((hour) => !Number.isFinite(hour) || hour < 0)) return null
  if (!Number.isFinite(workload.monthlyBudgetInr) || workload.monthlyBudgetInr < 0) return null
  if (!Number.isFinite(workload.storageGb) || workload.storageGb < 0 ||
    !Number.isFinite(workload.monthlyOutboundGb) || workload.monthlyOutboundGb < 0) return null
  return {
    peakRps: Math.max(...hours),
    storageGb: workload.storageGb,
    monthlyOutboundGb: workload.monthlyOutboundGb,
    // Workload Builder uses zero for an unassigned budget.
    monthlyBudgetInr: workload.monthlyBudgetInr === 0 ? null : workload.monthlyBudgetInr,
    ...assumptions,
  }
}
