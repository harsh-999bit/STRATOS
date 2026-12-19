import type { Metadata } from 'next'
import { WorkloadBuilder } from '@/components/app/workload/workload-builder'
import { getModule } from '@/lib/app/modules'

export const metadata: Metadata = { title: 'Workload Intelligence' }

export default function WorkloadPage() {
  const workload = getModule('workload')
  return <WorkloadBuilder description={workload.description} />
}
