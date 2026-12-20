export type CostOptionId = 'on-demand' | 'reserved' | 'paas' | 'saas' | 'on-prem'
export type ResourcePricing = 'unknown' | 'rate-card' | 'not-separately-billed'
export type ResourceAssumptions = { storage: ResourcePricing; transfer: ResourcePricing }

export type CostInput = {
  peakRps: number
  storageGb: number
  monthlyOutboundGb: number
  monthlyBudgetInr: number | null
  saasBillableUsers: number | null
  resourceAssumptions: { saas: ResourceAssumptions; onPrem: ResourceAssumptions }
}

export type CostCharge = {
  amount: number | null
  explanation: string
  components?: { label: string; amount: number }[]
}
export type CostOption = {
  id: CostOptionId
  name: string
  compute: CostCharge
  storage: CostCharge
  transfer: CostCharge
  knownSubtotal: number
  total: number | null
  budgetStatus: 'under' | 'over' | 'at' | 'unassigned' | 'unresolved'
  budgetDifference: number | null
  capacity: string
  warnings: string[]
}

export type CostEstimate =
  | { status: 'invalid'; errors: string[] }
  | { status: 'ready'; options: CostOption[]; subscriberError: string | null }
