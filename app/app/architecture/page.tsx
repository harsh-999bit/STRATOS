import type { Metadata } from 'next'
import { ModuleWorkspace } from '@/components/app/module-workspace'

export const metadata: Metadata = { title: 'Architecture Visualizer' }

export default function ArchitecturePage() {
  return <ModuleWorkspace moduleId="architecture" />
}
