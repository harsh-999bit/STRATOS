import {
  APPLICATION_CATEGORIES,
  AVAILABILITY_REQUIREMENTS,
  DATA_SENSITIVITY_LEVELS,
  OS_CONTROL_LEVELS,
  type WorkloadFieldErrors,
  type WorkloadFormValues,
} from './types'

const NAME_MAX = 80
const DESCRIPTION_MAX = 600
const HOURS = 24
const MAX_RPS = 10_000_000

export type WorkloadValidationResult =
  | { ok: true; value: WorkloadFormValues }
  | { ok: false; errors: WorkloadFieldErrors }

export function validateWorkload(input: WorkloadFormValues): WorkloadValidationResult {
  const errors: WorkloadFieldErrors = {}
  const name = input.name.trim()
  const description = input.description.trim()

  if (name.length < 2) {
    errors.name = 'Enter an application name of at least 2 characters.'
  } else if (name.length > NAME_MAX) {
    errors.name = `Keep the application name under ${NAME_MAX} characters.`
  } else if (/[\u0000-\u001F]/.test(name)) {
    errors.name = 'Remove line breaks from the application name.'
  }

  if (!(APPLICATION_CATEGORIES as readonly string[]).includes(input.category)) {
    errors.category = 'Choose an application category.'
  }

  if (description.length < 10) {
    errors.description = 'Describe the application in at least 10 characters.'
  } else if (description.length > DESCRIPTION_MAX) {
    errors.description = `Keep the description under ${DESCRIPTION_MAX} characters.`
  }

  requireInteger(input.dailyActiveUsers, 'daily active users', 'dailyActiveUsers', errors, { min: 1, max: 1_000_000_000 })
  requireInteger(input.peakConcurrentUsers, 'peak concurrent users', 'peakConcurrentUsers', errors, {
    min: 1,
    max: 1_000_000_000,
  })
  if (
    !errors.dailyActiveUsers &&
    !errors.peakConcurrentUsers &&
    input.peakConcurrentUsers > input.dailyActiveUsers
  ) {
    errors.peakConcurrentUsers = 'Peak concurrent users cannot exceed daily active users.'
  }

  requireNumber(input.averageRequestsPerSecond, 'an average request rate', 'averageRequestsPerSecond', errors, {
    min: 0.1,
    max: MAX_RPS,
  })
  requireInteger(input.averageProcessingMs, 'average processing time in milliseconds', 'averageProcessingMs', errors, {
    min: 1,
    max: 600_000,
  })

  if (input.trafficPattern !== 'custom' && input.trafficPattern !== 'steady' && input.trafficPattern !== 'daytime-peak' && input.trafficPattern !== 'evening-peak' && input.trafficPattern !== 'highly-variable') {
    errors.trafficPattern = 'Choose a traffic pattern.'
  }

  if (!Array.isArray(input.hourlyRequestsPerSecond) || input.hourlyRequestsPerSecond.length !== HOURS) {
    errors.hourlyRequestsPerSecond = 'The traffic profile needs one value for each of the 24 hours.'
  } else if (input.hourlyRequestsPerSecond.some((hour) => !Number.isFinite(hour))) {
    errors.hourlyRequestsPerSecond = 'Enter a request rate for every hour.'
  } else if (input.hourlyRequestsPerSecond.some((hour) => hour < 0 || hour > MAX_RPS)) {
    errors.hourlyRequestsPerSecond = `Each hour must be between 0 and ${MAX_RPS.toLocaleString('en-IN')} requests per second.`
  }

  requireNumber(input.cpuCores, 'CPU cores', 'cpuCores', errors, { min: 0.25, max: 1024 })
  requireNumber(input.ramGb, 'RAM in GB', 'ramGb', errors, { min: 0.5, max: 4096 })
  requireNumber(input.storageGb, 'storage in GB', 'storageGb', errors, { min: 1, max: 10_000_000 })
  requireNumber(input.monthlyOutboundGb, 'monthly outbound transfer in GB', 'monthlyOutboundGb', errors, {
    min: 0,
    max: 1_000_000_000,
  })

  if (!(AVAILABILITY_REQUIREMENTS as readonly string[]).includes(input.availability)) {
    errors.availability = 'Choose an availability requirement.'
  }
  if (!(DATA_SENSITIVITY_LEVELS as readonly string[]).includes(input.dataSensitivity)) {
    errors.dataSensitivity = 'Choose a data sensitivity level.'
  }
  if (!(OS_CONTROL_LEVELS as readonly string[]).includes(input.osControl)) {
    errors.osControl = 'Choose whether OS-level control is required.'
  }
  if (typeof input.campusDataResidency !== 'boolean') {
    errors.campusDataResidency = 'Choose whether campus data residency is required.'
  }

  requireNumber(input.monthlyBudgetInr, 'a monthly budget in INR', 'monthlyBudgetInr', errors, {
    min: 0,
    max: 1_000_000_000_000,
  })
  if (!errors.monthlyBudgetInr && !Number.isInteger(input.monthlyBudgetInr)) {
    errors.monthlyBudgetInr = 'Enter the monthly budget as a whole number of rupees.'
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  return {
    ok: true,
    value: {
      ...input,
      name,
      description,
      hourlyRequestsPerSecond: input.hourlyRequestsPerSecond.map((hour) => Math.round(hour * 10) / 10),
    },
  }
}

function requireInteger(
  value: number,
  label: string,
  field: keyof WorkloadFieldErrors,
  errors: WorkloadFieldErrors,
  bounds: { min: number; max: number },
) {
  if (!Number.isFinite(value)) {
    errors[field] = `Enter ${label}.`
    return
  }
  if (!Number.isInteger(value)) {
    errors[field] = `Enter ${label} as a whole number.`
    return
  }
  if (value < bounds.min || value > bounds.max) {
    errors[field] = `Enter ${label} between ${bounds.min.toLocaleString('en-IN')} and ${bounds.max.toLocaleString('en-IN')}.`
  }
}

function requireNumber(
  value: number,
  label: string,
  field: keyof WorkloadFieldErrors,
  errors: WorkloadFieldErrors,
  bounds: { min: number; max: number },
) {
  if (!Number.isFinite(value)) {
    errors[field] = `Enter ${label}.`
    return
  }
  if (value < bounds.min || value > bounds.max) {
    errors[field] = `Enter ${label} between ${bounds.min.toLocaleString('en-IN')} and ${bounds.max.toLocaleString('en-IN')}.`
  }
}
