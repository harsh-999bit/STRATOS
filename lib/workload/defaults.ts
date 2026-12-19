import { scaleTemplate } from './traffic'
import type { SavedWorkload, WorkloadFormValues } from './types'

export function createDefaultWorkload(): WorkloadFormValues {
  const averageRequestsPerSecond = 40
  const trafficPattern = 'daytime-peak' as const
  return {
    name: '',
    category: 'Web application',
    description: '',
    dailyActiveUsers: 8000,
    peakConcurrentUsers: 600,
    averageRequestsPerSecond,
    averageProcessingMs: 120,
    trafficPattern,
    hourlyRequestsPerSecond: scaleTemplate(trafficPattern, averageRequestsPerSecond),
    cpuCores: 4,
    ramGb: 16,
    storageGb: 200,
    monthlyOutboundGb: 500,
    availability: '99.9',
    dataSensitivity: 'internal',
    osControl: 'none',
    campusDataResidency: false,
    monthlyBudgetInr: 50000,
  }
}

export function toFormValues(workload: SavedWorkload): WorkloadFormValues {
  return {
    name: workload.name,
    category: workload.category,
    description: workload.description,
    dailyActiveUsers: workload.dailyActiveUsers,
    peakConcurrentUsers: workload.peakConcurrentUsers,
    averageRequestsPerSecond: workload.averageRequestsPerSecond,
    averageProcessingMs: workload.averageProcessingMs,
    trafficPattern: workload.trafficPattern,
    hourlyRequestsPerSecond: [...workload.hourlyRequestsPerSecond],
    cpuCores: workload.cpuCores,
    ramGb: workload.ramGb,
    storageGb: workload.storageGb,
    monthlyOutboundGb: workload.monthlyOutboundGb,
    availability: workload.availability,
    dataSensitivity: workload.dataSensitivity,
    osControl: workload.osControl,
    campusDataResidency: workload.campusDataResidency,
    monthlyBudgetInr: workload.monthlyBudgetInr,
  }
}

export function sameWorkloadDraft(left: WorkloadFormValues, right: WorkloadFormValues): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}
