import type { Metadata } from 'next'
import { ConnectionsWorkspace } from '@/components/app/connections/connections-workspace'

export const metadata: Metadata = { title: 'Connected Applications' }

export default function ConnectionsPage() {
  return <ConnectionsWorkspace />
}
