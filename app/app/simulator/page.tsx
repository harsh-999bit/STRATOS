import type { Metadata } from 'next'
import { SimulatorWorkspace } from '@/components/app/simulator/simulator-workspace'

export const metadata: Metadata = { title: 'Elasticity Simulator' }

export default function SimulatorPage() {
  return <SimulatorWorkspace />
}
