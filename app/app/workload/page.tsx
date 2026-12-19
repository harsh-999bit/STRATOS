import type { Metadata } from 'next'
import { ModuleWorkspace } from '@/components/app/module-workspace'

export const metadata: Metadata = { title: 'Workload Intelligence' }

export default function WorkloadPage() {
  return <ModuleWorkspace moduleId="workload" />
}
