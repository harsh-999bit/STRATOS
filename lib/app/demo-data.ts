// Demonstration data only. Nothing here reflects provisioned or connected infrastructure.

export const DEMO_METRICS = [
  { label: 'Avg. CPU utilization', value: '38%', detail: 'Across 3 demo workloads', trend: [42, 40, 44, 39, 36, 37, 38] },
  { label: 'Est. monthly spend', value: '$48,210', detail: 'Equivalent on-demand pricing', trend: [51, 50, 49, 50, 48, 48, 48] },
  { label: 'Idle resources', value: '14', detail: 'Below 10% utilization for 7 days', trend: [19, 18, 17, 17, 16, 15, 14] },
  { label: 'Forecast peak demand', value: '+32%', detail: 'Next 30 days vs. current peak', trend: [20, 22, 25, 27, 28, 30, 32] },
]

export const DEMO_UTILIZATION = [34, 36, 41, 38, 35, 33, 30, 37, 44, 46, 42, 39, 37, 38]

export const DEMO_SPEND = [
  { category: 'Compute', share: 54 },
  { category: 'Storage', share: 21 },
  { category: 'Network', share: 14 },
  { category: 'Managed services', share: 11 },
]

export const DEMO_SCENARIOS = [
  { name: 'Checkout API — holiday peak', type: 'Web API', model: 'PaaS', cost: '$4,820/mo', updated: '2 days ago' },
  { name: 'Analytics pipeline', type: 'Batch processing', model: 'IaaS', cost: '$12,640/mo', updated: '5 days ago' },
  { name: 'Customer portal', type: 'Web application', model: 'PaaS', cost: '$2,310/mo', updated: '1 week ago' },
]
