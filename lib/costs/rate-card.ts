/** CloudWise monthly rate card. Currency is INR. */
export const CLOUDWISE_RATE_CARD = {
  monthHours: 720,
  iaas: [
    { name: 'Small', ratePerHour: 4, capacityRps: 100 },
    { name: 'Medium', ratePerHour: 8, capacityRps: 200 },
    { name: 'Large', ratePerHour: 16, capacityRps: 400 },
  ],
  reservedDiscount: 0.4,
  paas: { ratePerHour: 6, capacityRps: 150 },
  saas: { ratePerUserMonth: 150 },
  onPrem: { purchase: 240_000, amortizationMonths: 36, monthlyUpkeep: 3_000, capacityRps: 400 },
  storagePerGbMonth: 2,
  transferPerGb: 5,
} as const
