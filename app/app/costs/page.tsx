import type { Metadata } from 'next'
import { ModuleWorkspace } from '@/components/app/module-workspace'

export const metadata: Metadata = { title: 'Cost Intelligence' }

export default function CostsPage() {
  return <ModuleWorkspace moduleId="costs" />
}
