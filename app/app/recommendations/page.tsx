import type { Metadata } from 'next'
import { ModuleWorkspace } from '@/components/app/module-workspace'

export const metadata: Metadata = { title: 'Infrastructure Recommendations' }

export default function RecommendationsPage() {
  return <ModuleWorkspace moduleId="recommendations" />
}
