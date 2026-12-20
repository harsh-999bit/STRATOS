import type { CostOption } from './types'

export function compareCosts(options: CostOption[]) {
  const complete = options.filter((option): option is CostOption & { total: number } => option.total !== null)
  if (!complete.length) return { cheapest: [], mostExpensive: [], spread: null, completeCount: 0 }
  const low = Math.min(...complete.map((option) => option.total))
  const high = Math.max(...complete.map((option) => option.total))
  return {
    cheapest: complete.filter((option) => Math.abs(option.total - low) < 0.000001),
    mostExpensive: complete.filter((option) => Math.abs(option.total - high) < 0.000001),
    spread: high - low,
    completeCount: complete.length,
  }
}

export function formatInr(amount: number): string {
  return formatPaise(toPaise(amount))
}

/** Round nonnegative rupee amounts to the nearest paise, with halves rounded up. */
export function toPaise(amount: number): number {
  const [coefficient, exponent = '0'] = amount.toString().split('e')
  return Math.round(Number(`${coefficient}e${Number(exponent) + 2}`))
}

/** Multiply a decimal quantity by a whole-rupee rate without binary tie errors. */
export function multiplyRate(quantity: number, rate: number): number {
  const [coefficient, exponent = '0'] = quantity.toString().split('e')
  const [whole, fraction = ''] = coefficient.split('.')
  const digits = BigInt(whole + fraction) * BigInt(rate)
  return Number(`${digits}e${Number(exponent) - fraction.length}`)
}

export function formatPaise(paise: number): string {
  const fraction = paise % 100
  const rupees = (paise - fraction) / 100
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).formatToParts(rupees).map((part) => part.type === 'fraction' ? String(fraction).padStart(2, '0') : part.value).join('')
}
