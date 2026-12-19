import Link from 'next/link'
import { Plus } from 'lucide-react'
import { PageHeader, primaryButton, secondaryButton } from '@/components/app/page-header'
import { WorkflowStrip } from '@/components/app/overview/workflow-strip'
import { MetricCards } from '@/components/app/overview/metric-cards'
import { UtilizationPanel } from '@/components/app/overview/utilization-panel'
import { RecentScenarios } from '@/components/app/overview/recent-scenarios'
import { ModuleGrid } from '@/components/app/overview/module-grid'

export default function OverviewPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        eyebrow={
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Demo workspace</p>
        }
        title="Infrastructure Intelligence"
        description="Understand your workloads. Make smarter infrastructure decisions."
        actions={
          <>
            <Link href="/app/scenarios" className={secondaryButton}>
              Open scenarios
            </Link>
            <Link href="/app/workload" className={primaryButton}>
              <Plus className="size-4" aria-hidden="true" />
              Create New Workload
            </Link>
          </>
        }
      />

      <WorkflowStrip />

      <section aria-label="Workspace metrics" className="flex flex-col gap-3">
        <MetricCards />
        <p className="text-xs text-muted-foreground">
          All figures on this page are demonstration data. No cloud accounts are connected and no infrastructure has
          been provisioned.
        </p>
      </section>

      <div className="grid gap-3 lg:grid-cols-3">
        <UtilizationPanel />
        <RecentScenarios />
      </div>

      <ModuleGrid />
    </div>
  )
}
