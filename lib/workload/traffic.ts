import { TRAFFIC_PATTERNS, type TrafficPattern } from './types'

const STEADY = Array.from({ length: 24 }, () => 1)

/** Relative demand. 1 is the busiest hour in that shape. */
const TEMPLATE_WEIGHTS: Record<TrafficPattern, readonly number[]> = {
  steady: STEADY,
  'daytime-peak': [
    0.15, 0.12, 0.1, 0.1, 0.12, 0.18, 0.3, 0.5, 0.75, 0.9, 1, 1, 0.95, 1, 1, 0.9, 0.8, 0.62, 0.48, 0.36, 0.28,
    0.22, 0.18, 0.16,
  ],
  'evening-peak': [
    0.22, 0.16, 0.12, 0.1, 0.1, 0.12, 0.18, 0.28, 0.4, 0.48, 0.5, 0.48, 0.45, 0.42, 0.48, 0.62, 0.78, 0.9, 1, 1,
    0.95, 0.8, 0.55, 0.35,
  ],
  'highly-variable': [
    0.2, 0.15, 0.8, 0.25, 0.95, 0.3, 0.2, 0.7, 0.35, 1, 0.4, 0.85, 0.3, 0.75, 0.2, 1, 0.45, 0.9, 0.25, 0.65, 0.15,
    0.85, 0.4, 0.2,
  ],
}

export const TRAFFIC_PATTERN_DETAILS: Record<TrafficPattern, { label: string; description: string }> = {
  steady: {
    label: 'Steady traffic',
    description: 'Nearly flat demand through the day.',
  },
  'daytime-peak': {
    label: 'Daytime peak',
    description: 'Rises through working hours and falls overnight.',
  },
  'evening-peak': {
    label: 'Evening peak',
    description: 'Builds in the late afternoon and peaks at night.',
  },
  'highly-variable': {
    label: 'Highly variable',
    description: 'Sharp swings from hour to hour.',
  },
}

export function isTrafficPattern(value: string): value is TrafficPattern {
  return (TRAFFIC_PATTERNS as readonly string[]).includes(value)
}

/**
 * Scale a template so the 24-hour mean matches `averageRps` to one decimal place.
 * Leftover tenths go to the hours with the largest fractional share.
 */
export function scaleTemplate(pattern: TrafficPattern, averageRps: number): number[] {
  const weights = TEMPLATE_WEIGHTS[pattern]
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0)
  const targetTenths = Math.max(0, Math.round(averageRps * 10)) * weights.length
  const exact = weights.map((weight) => (weight / weightSum) * targetTenths)
  const tenths = exact.map((value) => Math.floor(value))
  let remainder = targetTenths - tenths.reduce((sum, value) => sum + value, 0)

  const byFraction = exact
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((left, right) => right.fraction - left.fraction || left.index - right.index)

  if (remainder > 0) {
    for (let step = 0; step < remainder; step += 1) {
      const target = byFraction[step % byFraction.length]
      if (!target) break
      tenths[target.index] += 1
    }
  } else if (remainder < 0) {
    const bySize = tenths
      .map((value, index) => ({ index, value }))
      .sort((left, right) => right.value - left.value || left.index - right.index)
    let step = 0
    while (remainder < 0 && step < 10000) {
      const target = bySize[step % bySize.length]
      if (!target) break
      if (tenths[target.index] > 0) {
        tenths[target.index] -= 1
        remainder += 1
      }
      step += 1
    }
  }

  return tenths.map((value) => value / 10)
}

export function profileStats(hours: readonly number[]): { peak: number; average: number } {
  if (hours.length === 0) return { peak: 0, average: 0 }
  let peak = 0
  let sum = 0
  for (const hour of hours) {
    const safe = Number.isFinite(hour) ? hour : 0
    peak = Math.max(peak, safe)
    sum += safe
  }
  return { peak, average: sum / hours.length }
}

export function formatRps(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(value)
}

export function roundRps(value: number): number {
  if (!Number.isFinite(value)) return Number.NaN
  return Math.round(value * 10) / 10
}
