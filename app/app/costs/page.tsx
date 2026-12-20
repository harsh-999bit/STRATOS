import type { Metadata } from 'next'
import { CostWorkspace } from '@/components/app/costs/cost-workspace'

export const metadata: Metadata = { title: 'Cost Intelligence' }

export default function CostsPage() {
  return <CostWorkspace />
}
