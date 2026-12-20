import Link from 'next/link'
import { secondaryButton } from '@/components/app/page-header'

export default function ScenarioNotFound() {
  return <main className="mx-auto flex max-w-3xl flex-col items-start gap-4 p-6">
    <h1 className="font-heading text-2xl font-semibold">Scenario not found</h1>
    <p className="text-sm text-muted-foreground">This link is invalid or the scenario has been deleted.</p>
    <Link href="/app/scenarios" className={secondaryButton}>Back to STRATOS</Link>
  </main>
}
