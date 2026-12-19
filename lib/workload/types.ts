export const APPLICATION_CATEGORIES = [
  'Web application',
  'Web API',
  'Mobile backend',
  'Batch processing',
  'Data pipeline',
  'Machine learning',
  'Internal tool',
] as const

export const TRAFFIC_PATTERNS = ['steady', 'daytime-peak', 'evening-peak', 'highly-variable'] as const

export const AVAILABILITY_REQUIREMENTS = ['99.0', '99.9', '99.95', '99.99'] as const

export const DATA_SENSITIVITY_LEVELS = ['public', 'internal', 'confidential', 'restricted'] as const

export const OS_CONTROL_LEVELS = ['none', 'preferred', 'required'] as const

export type ApplicationCategory = (typeof APPLICATION_CATEGORIES)[number]
export type TrafficPattern = (typeof TRAFFIC_PATTERNS)[number]
export type TrafficPatternSelection = TrafficPattern | 'custom'
export type AvailabilityRequirement = (typeof AVAILABILITY_REQUIREMENTS)[number]
export type DataSensitivity = (typeof DATA_SENSITIVITY_LEVELS)[number]
export type OsControlRequirement = (typeof OS_CONTROL_LEVELS)[number]

export type WorkloadFormValues = {
  name: string
  category: ApplicationCategory
  description: string
  dailyActiveUsers: number
  peakConcurrentUsers: number
  averageRequestsPerSecond: number
  averageProcessingMs: number
  trafficPattern: TrafficPatternSelection
  hourlyRequestsPerSecond: number[]
  cpuCores: number
  ramGb: number
  storageGb: number
  monthlyOutboundGb: number
  availability: AvailabilityRequirement
  dataSensitivity: DataSensitivity
  osControl: OsControlRequirement
  campusDataResidency: boolean
  monthlyBudgetInr: number
}

export type SavedWorkload = WorkloadFormValues & {
  id: string
  createdAt: string
  updatedAt: string
}

export type WorkloadField = keyof WorkloadFormValues

export type WorkloadFieldErrors = Partial<Record<WorkloadField, string>>

export type WorkloadStore = {
  version: 1
  activeId: string | null
  workloads: SavedWorkload[]
}

export const WORKLOAD_FIELD_ORDER = [
  'name',
  'category',
  'description',
  'dailyActiveUsers',
  'peakConcurrentUsers',
  'averageRequestsPerSecond',
  'averageProcessingMs',
  'trafficPattern',
  'hourlyRequestsPerSecond',
  'cpuCores',
  'ramGb',
  'storageGb',
  'monthlyOutboundGb',
  'availability',
  'dataSensitivity',
  'osControl',
  'campusDataResidency',
  'monthlyBudgetInr',
] as const satisfies readonly WorkloadField[]

export function workloadFieldId(field: WorkloadField): string {
  return `workload-${field}`
}
