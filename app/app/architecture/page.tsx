import type { Metadata } from 'next'
import { ArchitectureWorkspace } from '@/components/app/architecture/architecture-workspace'

export const metadata: Metadata = { title: 'Architecture Visualizer' }

export default function ArchitecturePage() {
  return <ArchitectureWorkspace />
}
