import {
  APPLICATION_CATEGORIES,
  AVAILABILITY_REQUIREMENTS,
  DATA_SENSITIVITY_LEVELS,
  OS_CONTROL_LEVELS,
  validateWorkload,
  type SavedWorkload,
  type WorkloadFormValues,
} from '@/lib/workload'
import type { RecommendationAssessment } from './types'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string'
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isOneOf(value: unknown, allowed: readonly string[]): value is string {
  return typeof value === 'string' && allowed.includes(value)
}

function isProfile(value: unknown): value is WorkloadFormValues {
  if (!isRecord(value)) return false
  const numbers = [
    value.dailyActiveUsers,
    value.peakConcurrentUsers,
    value.averageRequestsPerSecond,
    value.averageProcessingMs,
    value.cpuCores,
    value.ramGb,
    value.storageGb,
    value.monthlyOutboundGb,
    value.monthlyBudgetInr,
  ]
  return (
    isText(value.name) &&
    isText(value.description) &&
    isOneOf(value.category, APPLICATION_CATEGORIES) &&
    isOneOf(value.availability, AVAILABILITY_REQUIREMENTS) &&
    isOneOf(value.dataSensitivity, DATA_SENSITIVITY_LEVELS) &&
    isOneOf(value.osControl, OS_CONTROL_LEVELS) &&
    (value.trafficPattern === 'custom' ||
      value.trafficPattern === 'steady' ||
      value.trafficPattern === 'daytime-peak' ||
      value.trafficPattern === 'evening-peak' ||
      value.trafficPattern === 'highly-variable') &&
    numbers.every(isFiniteNumber) &&
    typeof value.campusDataResidency === 'boolean' &&
    Array.isArray(value.hourlyRequestsPerSecond) &&
    value.hourlyRequestsPerSecond.every(isFiniteNumber)
  )
}

export function validateRecommendationWorkload(input: unknown):
  | { ok: true; workload: SavedWorkload }
  | { ok: false; result: Extract<RecommendationAssessment, { status: 'invalid' }> } {
  if (!isProfile(input)) {
    return {
      ok: false,
      result: {
        status: 'invalid',
        errors: ['The active workload is missing required fields or contains unsupported values. Reopen it in Workload Builder and save a valid profile.'],
      },
    }
  }

  const validation = validateWorkload(input)
  if (!validation.ok) {
    return {
      ok: false,
      result: {
        status: 'invalid',
        errors: Object.values(validation.errors).filter((message): message is string => Boolean(message)),
      },
    }
  }

  const record = input as WorkloadFormValues & Partial<Pick<SavedWorkload, 'id' | 'createdAt' | 'updatedAt'>>
  return {
    ok: true,
    workload: {
      ...validation.value,
      id: record.id ?? 'unsaved',
      createdAt: record.createdAt ?? '',
      updatedAt: record.updatedAt ?? '',
    },
  }
}
