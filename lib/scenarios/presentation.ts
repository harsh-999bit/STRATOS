import { formatInr } from '@/lib/costs'
import type { ScenarioSnapshot } from './types'

export type DisplayRow = { label: string; value: string }
const amount = (value: number | null) => value === null ? 'Incomplete' : formatInr(value)

export function scenarioRows(snapshot: ScenarioSnapshot): { title: string; rows: DisplayRow[] }[] {
  const { workload: w, recommendations: r, costs, simulation: s } = snapshot
  return [
    { title: 'Workload', rows: [
      { label: 'Name', value: w.name }, { label: 'Category', value: w.category },
      { label: 'Description', value: w.description }, { label: 'Daily users', value: String(w.dailyActiveUsers) },
      { label: 'Peak concurrent users', value: String(w.peakConcurrentUsers) },
      { label: 'Average RPS (declared)', value: String(w.averageRequestsPerSecond) },
      { label: 'Peak RPS', value: String(r.traffic.peak) }, { label: 'Traffic pattern', value: w.trafficPattern },
      { label: 'Processing time', value: `${w.averageProcessingMs} ms` },
      { label: 'CPU / memory', value: `${w.cpuCores} cores / ${w.ramGb} GB` },
      { label: 'Storage', value: `${w.storageGb} GB` }, { label: 'Monthly outbound', value: `${w.monthlyOutboundGb} GB` },
      { label: 'Availability', value: `${w.availability}%` }, { label: 'OS control', value: w.osControl },
      { label: 'Data sensitivity', value: w.dataSensitivity }, { label: 'Campus residency', value: w.campusDataResidency ? 'Required' : 'Not required' },
      { label: 'Monthly budget', value: w.monthlyBudgetInr ? formatInr(w.monthlyBudgetInr) : 'Unassigned' },
    ] },
    { title: 'Recommendations', rows: [
      { label: 'Service model', value: r.bestServiceModels.map((item) => item.name).join(', ') || 'No compatible fit' },
      { label: 'Deployment model', value: r.bestDeploymentModels.map((item) => item.name).join(', ') || 'No compatible fit' },
      ...[...r.serviceModels, ...r.deploymentModels].map((item) => ({
        label: item.name, value: `${item.score}/100 · ${item.suitability} · ${item.compatibilityStatus}`,
      })),
    ] },
    { title: 'Monthly cost comparison', rows: costs.options.flatMap((option) => [
      { label: `${option.name} total`, value: amount(option.total) },
      { label: `${option.name} compute`, value: amount(option.compute.amount) },
      { label: `${option.name} storage`, value: amount(option.storage.amount) },
      { label: `${option.name} transfer`, value: amount(option.transfer.amount) },
      { label: `${option.name} budget`, value: option.budgetStatus },
    ]) },
    { title: '24-hour elasticity simulation', rows: s ? [
      { label: 'VM profile', value: s.vm.name },
      { label: 'Fixed compute', value: formatInr(s.fixed.computeCost) },
      { label: 'Elastic compute', value: formatInr(s.elastic.computeCost) },
      { label: 'Cost difference (fixed − elastic)', value: formatInr(Math.abs(s.comparison.costDifference)) + (s.comparison.costDifference < 0 ? ' more for elastic' : '') },
      { label: 'Savings percentage', value: s.comparison.savingsPercent === null ? 'Unavailable' : `${s.comparison.savingsPercent.toFixed(2)}%` },
      { label: 'Fixed / elastic instance-hours', value: `${s.fixed.instanceHours} / ${s.elastic.instanceHours}` },
      { label: 'Fixed / elastic over-provisioned instance-hours', value: `${s.fixed.overProvisionedInstanceHours} / ${s.elastic.overProvisionedInstanceHours}` },
      { label: 'Fixed / elastic SLA breaches', value: `${s.fixed.breachCount} / ${s.elastic.breachCount}` },
      { label: 'Fixed / elastic breach hours', value: `${s.fixed.breachHours} / ${s.elastic.breachHours}` },
    ] : [{ label: 'Simulation', value: 'Not saved' }] },
  ]
}
