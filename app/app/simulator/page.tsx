import type { Metadata } from 'next'
import { ModuleWorkspace } from '@/components/app/module-workspace'

export const metadata: Metadata = { title: 'Elasticity Simulator' }

export default function SimulatorPage() {
  return <ModuleWorkspace moduleId="simulator" />
}
