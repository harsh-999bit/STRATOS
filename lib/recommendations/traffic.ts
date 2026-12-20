import { profileStats, type WorkloadFormValues } from '@/lib/workload'

// The hourly curve is the source for both peak and sustained demand.
// Ignore differences up to half of the hourly input's 0.1 RPS precision.
export function recommendationTraffic(workload: WorkloadFormValues) {
  const { average, peak } = profileStats(workload.hourlyRequestsPerSecond)
  const declared = workload.averageRequestsPerSecond
  return { average, peak, declared, differs: Math.abs(average - declared) > 0.05 + 1e-9 }
}
