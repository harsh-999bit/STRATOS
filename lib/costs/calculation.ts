import { CLOUDWISE_RATE_CARD as rates } from './rate-card'
import { multiplyRate, toPaise } from './comparison'
import type { CostCharge, CostEstimate, CostInput, CostOption, ResourcePricing } from './types'

// Bound arithmetic to ranges that keep monthly totals within safe numeric limits.
const MAX_INPUT = 1_000_000_000_000
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_INPUT
const isPricing = (value: unknown): value is ResourcePricing =>
  value === 'unknown' || value === 'rate-card' || value === 'not-separately-billed'

type CoreInput = Omit<CostInput, 'saasBillableUsers'> & { saasBillableUsers?: unknown }

function validInput(value: unknown): value is CoreInput {
  if (!isRecord(value) || !isRecord(value.resourceAssumptions)) return false
  const { saas, onPrem } = value.resourceAssumptions
  const validAssumptions = (item: unknown) => isRecord(item) && isPricing(item.storage) && isPricing(item.transfer)
  return isAmount(value.peakRps) && isAmount(value.storageGb) && isAmount(value.monthlyOutboundGb) &&
    (value.monthlyBudgetInr === null || isAmount(value.monthlyBudgetInr)) &&
    validAssumptions(saas) && validAssumptions(onPrem)
}

function resourceCharge(quantity: number, rate: number, pricing: ResourcePricing, unit: string): CostCharge {
  if (quantity === 0) return { amount: 0, explanation: 'No usage recorded for this resource.' }
  if (pricing === 'unknown') return { amount: null, explanation: 'Applicability of the rate-card charge is unconfirmed.' }
  if (pricing === 'not-separately-billed') return { amount: 0, explanation: 'Assumed to have no separate charge by the user.' }
  return { amount: multiplyRate(quantity, rate), explanation: `${quantity} ${unit} × ₹${rate} per unit.` }
}

export function estimateCosts(input: unknown): CostEstimate {
  if (!validInput(input)) return { status: 'invalid', errors: ['Enter finite, nonnegative quantities within supported limits and valid pricing assumptions.'] }

  const users = input.saasBillableUsers
  const saasResourcePaise =
    (input.resourceAssumptions.saas.storage === 'rate-card' ? toPaise(multiplyRate(input.storageGb, rates.storagePerGbMonth)) : 0) +
    (input.resourceAssumptions.saas.transfer === 'rate-card' ? toPaise(multiplyRate(input.monthlyOutboundGb, rates.transferPerGb)) : 0)
  const validUsers = isAmount(users) && Number.isInteger(users) &&
    Number.isSafeInteger(toPaise(users * rates.saas.ratePerUserMonth) + saasResourcePaise)
  const subscriberError = users == null || validUsers ? null : 'Enter a nonnegative whole number of billable users within the supported range.'

  const tier = rates.iaas.find((item) => input.peakRps <= item.capacityRps) ?? rates.iaas[rates.iaas.length - 1]
  // Provision at least one instance or server for the full month, including at zero demand.
  const instances = Math.max(1, Math.ceil(input.peakRps / tier.capacityRps))
  const paasInstances = Math.max(1, Math.ceil(input.peakRps / rates.paas.capacityRps))
  const servers = Math.max(1, Math.ceil(input.peakRps / rates.onPrem.capacityRps))
  const iaasCompute = instances * tier.ratePerHour * rates.monthHours
  const storage = resourceCharge(input.storageGb, rates.storagePerGbMonth, 'rate-card', 'GB-month')
  const transfer = resourceCharge(input.monthlyOutboundGb, rates.transferPerGb, 'rate-card', 'GB')
  const budget = input.monthlyBudgetInr
  const options: CostOption[] = []

  function add(
    id: CostOption['id'], name: string, compute: CostCharge, capacity: string,
    storageCharge: CostCharge, transferCharge: CostCharge, warnings: string[] = [],
  ) {
    // Sum the same rounded components that the UI displays.
    const subtotalPaise = [compute, storageCharge, transferCharge].reduce((sum, charge) => sum + toPaise(charge.amount ?? 0), 0)
    const knownSubtotal = subtotalPaise / 100
    const total = [compute, storageCharge, transferCharge].some((charge) => charge.amount === null) ? null : knownSubtotal
    const difference = total === null || budget === null ? null : subtotalPaise - toPaise(budget)
    options.push({
      id, name, compute, storage: storageCharge, transfer: transferCharge, capacity, warnings,
      knownSubtotal, total,
      budgetStatus: budget === null ? 'unassigned' : difference === null ? 'unresolved' : difference > 0 ? 'over' : difference < 0 ? 'under' : 'at',
      budgetDifference: difference === null ? null : Math.abs(difference) / 100,
    })
  }

  const iaasCapacity = `${instances} × ${tier.name} VM (${tier.capacityRps} req/s each), ${instances * tier.capacityRps} req/s provisioned for a ${input.peakRps} req/s peak.`
  const iaasWarnings = instances > 1 ? ['Multiple VMs are required. Load distribution is assumed.'] : []
  add('on-demand', 'On-demand IaaS', {
    amount: iaasCompute, explanation: `${instances} × ₹${tier.ratePerHour}/hour × ${rates.monthHours} hours.`,
  }, iaasCapacity, storage, transfer, iaasWarnings)
  add('reserved', 'Reserved IaaS', {
    amount: iaasCompute * (1 - rates.reservedDiscount),
    explanation: `${instances} × ₹${tier.ratePerHour}/hour × ${rates.monthHours} hours × ${(1 - rates.reservedDiscount) * 100}%. Discount applies to compute only.`,
  }, iaasCapacity, storage, transfer, [...iaasWarnings, 'Reserved compute is charged for the full month even when idle.'])
  add('paas', 'PaaS', {
    amount: paasInstances * rates.paas.ratePerHour * rates.monthHours,
    explanation: `${paasInstances} × ₹${rates.paas.ratePerHour}/hour × ${rates.monthHours} hours.`,
  }, `${paasInstances} instance(s), ${rates.paas.capacityRps} req/s each, ${paasInstances * rates.paas.capacityRps} req/s provisioned.`,
  storage, transfer, paasInstances > 1 ? ['Multiple instances are required. Load distribution is assumed.'] : [])

  const assumedCharge = (quantity: number, rate: number, pricing: ResourcePricing, unit: string) =>
    resourceCharge(quantity, rate, pricing, unit)
  add('saas', 'SaaS', {
    amount: validUsers ? users * rates.saas.ratePerUserMonth : null,
    explanation: subscriberError ?? (!validUsers
      ? 'Billable subscription users have not been supplied.'
      : `${users} billable users × ₹${rates.saas.ratePerUserMonth}/user/month.`),
  }, 'Unlimited request capacity under the CloudWise rate card. SaaS is a software subscription.',
  assumedCharge(input.storageGb, rates.storagePerGbMonth, input.resourceAssumptions.saas.storage, 'GB-month'),
  assumedCharge(input.monthlyOutboundGb, rates.transferPerGb, input.resourceAssumptions.saas.transfer, 'GB'),
  ['Daily active users do not establish monthly billable subscriptions.'])

  add('on-prem', 'On-premise infrastructure', {
    amount: servers * (rates.onPrem.purchase / rates.onPrem.amortizationMonths + rates.onPrem.monthlyUpkeep),
    explanation: `${servers} server(s) × (₹${rates.onPrem.purchase} / ${rates.onPrem.amortizationMonths} months amortization + ₹${rates.onPrem.monthlyUpkeep} monthly upkeep).`,
    components: [
      { label: 'Monthly capital amortization', amount: servers * rates.onPrem.purchase / rates.onPrem.amortizationMonths },
      { label: 'Monthly upkeep', amount: servers * rates.onPrem.monthlyUpkeep },
    ],
  }, `${servers} server(s), ${rates.onPrem.capacityRps} req/s each, ${servers * rates.onPrem.capacityRps} req/s provisioned.`,
  assumedCharge(input.storageGb, rates.storagePerGbMonth, input.resourceAssumptions.onPrem.storage, 'GB-month'),
  assumedCharge(input.monthlyOutboundGb, rates.transferPerGb, input.resourceAssumptions.onPrem.transfer, 'GB'),
  servers > 1 ? ['Additional servers are required. Load distribution is assumed.'] : [])
  if (options.some((option) => !Number.isSafeInteger(toPaise(option.knownSubtotal)) ||
    [option.compute, option.storage, option.transfer].some((charge) => charge.amount !== null && !Number.isSafeInteger(toPaise(charge.amount))))) {
    return { status: 'invalid', errors: ['The calculated cost exceeds the supported currency precision.'] }
  }
  return { status: 'ready', options, subscriberError }
}
