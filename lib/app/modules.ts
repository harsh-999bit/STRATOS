import { Activity, Bookmark, Layers, Network, Scale, TrendingUp, type LucideIcon } from 'lucide-react'

export type WorkflowStage = 'Understand' | 'Predict' | 'Recommend' | 'Optimize' | 'Manage'

export interface AppModule {
  id: string
  href: string
  navLabel: string
  title: string
  description: string
  stage: WorkflowStage
  icon: LucideIcon
  inputs: string[]
  outputs: string[]
}

export const MODULES: AppModule[] = [
  {
    id: 'workload',
    href: '/app/workload',
    navLabel: 'Workload',
    title: 'Workload Intelligence',
    description: 'Define application demand, traffic patterns, storage requirements and performance expectations.',
    stage: 'Understand',
    icon: Activity,
    inputs: ['Application type and architecture style', 'Expected requests per second and peak hours', 'Storage volume and growth rate', 'Latency and availability targets'],
    outputs: ['Normalized workload profile', 'Traffic pattern summary', 'Resource requirement baseline'],
  },
  {
    id: 'recommendations',
    href: '/app/recommendations',
    navLabel: 'Recommendations',
    title: 'Infrastructure Recommendations',
    description: 'Discover the right cloud service model and deployment architecture based on your workload.',
    stage: 'Recommend',
    icon: Layers,
    inputs: ['A saved workload profile', 'Operational preferences and team expertise', 'Compliance and data-residency constraints'],
    outputs: ['IaaS, PaaS and SaaS fit ranking', 'Deployment model recommendation', 'Explained reasoning for each choice'],
  },
  {
    id: 'costs',
    href: '/app/costs',
    navLabel: 'Costs',
    title: 'Cost Intelligence',
    description: 'Compare infrastructure costs, understand resource utilization and discover opportunities to reduce spending.',
    stage: 'Optimize',
    icon: Scale,
    inputs: ['Recommended configuration', 'Region and pricing model', 'Expected utilization levels'],
    outputs: ['Like-for-like provider comparison', 'Cost breakdown by resource', 'Savings opportunities'],
  },
  {
    id: 'simulator',
    href: '/app/simulator',
    navLabel: 'Simulator',
    title: 'Elasticity Simulator',
    description: 'Simulate 24-hour traffic patterns, observe scaling decisions and understand infrastructure efficiency.',
    stage: 'Predict',
    icon: TrendingUp,
    inputs: ['Traffic curve over 24 hours', 'Instance capacity and scaling thresholds', 'Cooldown and minimum instance settings'],
    outputs: ['Instance count timeline', 'Capacity versus demand chart', 'Efficiency and over-provisioning metrics'],
  },
  {
    id: 'scenarios',
    href: '/app/scenarios',
    navLabel: 'Scenarios',
    title: 'Saved Scenarios',
    description: 'Store, compare and revisit workload scenarios and the decisions made for each of them.',
    stage: 'Manage',
    icon: Bookmark,
    inputs: ['Workload profiles', 'Recommendation and cost results', 'Simulation runs'],
    outputs: ['Scenario library', 'Side-by-side comparison', 'Decision history'],
  },
  {
    id: 'architecture',
    href: '/app/architecture',
    navLabel: 'Architecture',
    title: 'Architecture Visualizer',
    description: 'See the recommended deployment architecture as a clear, layered system diagram.',
    stage: 'Recommend',
    icon: Network,
    inputs: ['Recommended service model', 'Deployment model and regions', 'Core application components'],
    outputs: ['Layered architecture diagram', 'Component and dependency map', 'Exportable overview'],
  },
]

export const NAV_ITEMS = [
  { href: '/app', label: 'Overview' },
  ...MODULES.filter((m) => m.id !== 'architecture').map((m) => ({ href: m.href, label: m.navLabel })),
  { href: '/app/connections', label: 'Connections' },
]

export function getModule(id: string) {
  const found = MODULES.find((m) => m.id === id)
  if (!found) throw new Error(`Unknown module: ${id}`)
  return found
}

export const WORKFLOW: { stage: WorkflowStage; title: string; body: string; href: string }[] = [
  { stage: 'Understand', title: 'Understand', body: 'Profile the workload and its demand.', href: '/app/workload' },
  { stage: 'Predict', title: 'Predict', body: 'Simulate traffic and scaling behaviour.', href: '/app/simulator' },
  { stage: 'Recommend', title: 'Recommend', body: 'Find the right service and deployment model.', href: '/app/recommendations' },
  { stage: 'Optimize', title: 'Optimize', body: 'Compare costs and reduce waste.', href: '/app/costs' },
]
