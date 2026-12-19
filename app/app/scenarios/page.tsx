import type { Metadata } from 'next'
import { ModuleWorkspace } from '@/components/app/module-workspace'

export const metadata: Metadata = { title: 'Saved Scenarios' }

export default function ScenariosPage() {
  return <ModuleWorkspace moduleId="scenarios" />
}
