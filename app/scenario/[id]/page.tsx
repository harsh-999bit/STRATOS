import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AppBackground } from '@/components/app/app-background'
import { PageHeader, Panel, secondaryButton } from '@/components/app/page-header'
import { ScenarioDetails } from '@/components/app/scenarios/scenario-details'
import { getScenario, ScenarioError } from '@/lib/scenarios/repository'
import type { Scenario } from '@/lib/scenarios/types'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Shared scenario · STRATOS' }

export default async function SharedScenarioPage({ params }: { params: Promise<{ id: string }> }) {
  let scenario: Scenario
  try { scenario = await getScenario((await params).id) }
  catch (error) {
    if (error instanceof ScenarioError && (error.status === 400 || error.status === 404)) notFound()
    return <main className="mx-auto max-w-3xl p-6">
      <Panel className="flex flex-col gap-4 p-6">
        <h1 className="font-heading text-xl font-semibold">Scenario unavailable</h1>
        <p role="alert" className="text-sm text-muted-foreground">Scenario storage is currently unavailable. Try again later.</p>
        <Link href="/app/scenarios" className={secondaryButton}>Back to STRATOS</Link>
      </Panel>
    </main>
  }
  return <div className="min-h-svh">
    <AppBackground />
    <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-8 md:px-6 md:py-12">
      <PageHeader title={scenario.name} description={`Read-only snapshot · Created ${new Date(scenario.createdAt).toLocaleString('en-IN', { timeZone: 'UTC' })} UTC`}
        eyebrow={<p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Shared scenario</p>}
        actions={<Link href="/app/scenarios" className={secondaryButton}>Back to STRATOS</Link>} />
      <ScenarioDetails scenario={scenario} />
    </main>
  </div>
}
