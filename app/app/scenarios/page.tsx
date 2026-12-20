import type { Metadata } from 'next'
import { ScenarioWorkspace } from '@/components/app/scenarios/scenario-workspace'

export const metadata: Metadata = { title: 'Saved Scenarios' }

export default function ScenariosPage() {
  return <ScenarioWorkspace />
}
