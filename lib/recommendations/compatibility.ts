import type { WorkloadFormValues } from '@/lib/workload'
import type { AlternativeId, Compatibility } from './types'

export function assessCompatibility(id: AlternativeId, workload: WorkloadFormValues): {
  status: Compatibility
  reasons: string[]
} {
  if (workload.osControl === 'required' && (id === 'paas' || id === 'saas')) {
    return { status: 'incompatible', reasons: ['Required host OS control is unavailable in this service model.'] }
  }
  if (id === 'saas') {
    return { status: 'conditional', reasons: ['A suitable ready-made product must be identified and its features checked. SaaS cannot host a custom application unchanged.'] }
  }
  if (id === 'paas' && (workload.cpuCores >= 32 || workload.ramGb >= 128)) {
    return { status: 'conditional', reasons: ['The requested compute footprint requires verification against platform instance limits.'] }
  }
  if (id === 'community-cloud' && workload.osControl === 'required') {
    return { status: 'conditional', reasons: ['Host control depends on the community provider’s offering.'] }
  }
  if (id.endsWith('-cloud') && workload.campusDataResidency) {
    return { status: 'conditional', reasons: ['Campus placement and all data paths require verification.'] }
  }
  return { status: 'compatible', reasons: ['No hard conflict is identified at the model level. Verify the selected offering.'] }
}
