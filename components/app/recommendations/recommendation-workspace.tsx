'use client'

import Link from 'next/link'
import { ArrowLeft, ArrowRight, CircleAlert } from 'lucide-react'
import { PageHeader, Panel, primaryButton, secondaryButton } from '@/components/app/page-header'
import { useActiveWorkload } from '@/lib/workload/use-active-workload'
import { assessWorkload } from '@/lib/recommendations'
import type { Recommendation } from '@/lib/recommendations'

export function RecommendationWorkspace() {
  const { ready, workload, error } = useActiveWorkload()
  const assessment = workload ? assessWorkload(workload) : null
  const invalid = assessment?.status === 'invalid' ? assessment : null
  const readyAssessment = assessment?.status === 'ready' ? assessment : null

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        crumb="Infrastructure Recommendations"
        eyebrow={<p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Recommend</p>}
        title="Infrastructure Recommendations"
        description="Compare service and deployment models against the active workload, with the decision factors and trade-offs shown alongside each score."
        actions={
          <Link href="/app/workload" className={secondaryButton}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Workload Builder
          </Link>
        }
      />

      {!ready ? <p role="status" className="text-sm text-muted-foreground">Loading active workload…</p> : null}

      {ready && error ? (
        <Notice title="Saved workload could not be read" body={error} />
      ) : null}

      {ready && !error && !workload ? (
        <Panel className="flex flex-col items-start gap-4 p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">No active workload</p>
          <h2 className="font-heading text-2xl font-semibold">Start with a workload profile</h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Recommendations use a saved active profile. Create a profile in Workload Builder, then return here to compare all seven alternatives.
          </p>
          <Link href="/app/workload" className={primaryButton}>
            Open Workload Builder <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Panel>
      ) : null}

      {invalid ? <Notice title="Recommendations unavailable" body={invalid.errors.join(' ')} /> : null}

      {readyAssessment ? (
        <>
          <Panel className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between md:p-6">
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Active workload</p>
              <h2 className="font-heading text-xl font-semibold">{readyAssessment.workload.name}</h2>
              <p className="text-sm text-muted-foreground">
                {readyAssessment.workload.category} · {readyAssessment.workload.dataSensitivity} data · {readyAssessment.workload.availability}% availability target
              </p>
            </div>
            <Link href="/app/workload" className={secondaryButton}>Edit workload</Link>
          </Panel>

          <section aria-labelledby="best-fit-heading" className="flex flex-col gap-4">
            <div>
              <h2 id="best-fit-heading" className="font-heading text-xl font-semibold">Best fit by decision</h2>
              <p className="mt-1 text-sm text-muted-foreground">The highest scoring compatible alternatives are shown together when tied. Conditional and incompatible alternatives remain in the comparisons below.</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <BestFit recommendations={readyAssessment.bestServiceModels} label="Cloud service model" />
              <BestFit recommendations={readyAssessment.bestDeploymentModels} label="Cloud deployment model" />
            </div>
          </section>

          <Panel className="flex flex-col gap-4 p-5 md:p-6">
            <div>
              <h2 className="font-heading text-lg font-semibold">Workload inputs used</h2>
              <p className="mt-1 text-sm text-muted-foreground">These profile values influence one or more decision rules.</p>
            </div>
            <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <Input label="Users" value={`${fmt(readyAssessment.workload.dailyActiveUsers)} daily · ${fmt(readyAssessment.workload.peakConcurrentUsers)} concurrent`} />
              <Input label="Hourly traffic" value={`${fmt(readyAssessment.traffic.average)} avg · ${fmt(readyAssessment.traffic.peak)} peak req/s`} />
              <Input label="Compute" value={`${fmt(readyAssessment.workload.cpuCores)} CPU · ${fmt(readyAssessment.workload.ramGb)} GB RAM`} />
              <Input label="Data movement" value={`${fmt(readyAssessment.workload.storageGb)} GB storage · ${fmt(readyAssessment.workload.monthlyOutboundGb)} GB outbound/mo`} />
              <Input label="OS control" value={capitalize(readyAssessment.workload.osControl)} />
              <Input label="Data sensitivity" value={capitalize(readyAssessment.workload.dataSensitivity)} />
              <Input label="Campus residency" value={readyAssessment.workload.campusDataResidency ? 'Required' : 'Not required'} />
              <Input label="Monthly budget" value={readyAssessment.workload.monthlyBudgetInr === 0 ? 'Not assigned' : formatInr(readyAssessment.workload.monthlyBudgetInr)} />
            </dl>
          </Panel>

          {readyAssessment.traffic.differs ? (
            <div role="status" className="rounded-xl border border-accent/30 bg-card/60 p-4 text-sm text-muted-foreground">
              The entered average is {fmt(readyAssessment.traffic.declared)} req/s, while the 24-hour curve averages {fmt(readyAssessment.traffic.average)} req/s. Recommendations use the hourly curve for average and peak traffic. The saved profile is unchanged.
            </div>
          ) : null}

          <RecommendationDimension title="Cloud service model" description="IaaS, PaaS, and SaaS are evaluated independently. SaaS means adopting ready-made software, not hosting a VM." alternatives={readyAssessment.serviceModels} />
          <RecommendationDimension title="Cloud deployment model" description="Residency and placement scores are conditional on verifying the actual provider, location, configuration, and data paths." alternatives={readyAssessment.deploymentModels} />

          <Panel className="p-5 md:p-6">
            <details>
              <summary className="cursor-pointer font-heading text-lg font-semibold text-foreground">Scoring method and thresholds</summary>
              <div className="mt-4 grid gap-5 text-sm leading-relaxed text-muted-foreground lg:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <h3 className="font-medium text-foreground">How scores are formed</h3>
                  <p>Every alternative starts at a neutral 50. Each matching decision rule adds or subtracts the explicit point value shown in its rationale. The result is bounded to 0–100. The service and deployment dimensions are scored independently.</p>
                  <p>Compatibility is assessed separately. Only compatible alternatives can be selected, and equal eligible scores are shown as ties. A score of 100 does not guarantee capacity or affordability.</p>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="font-medium text-foreground">Workload thresholds that trigger rules</h3>
                  <ul className="flex flex-col gap-1">
                    <li>High peak: 10,000 concurrent users or 1,000 peak req/s; very high: 50,000 concurrent users or 5,000 peak req/s.</li>
                    <li>High daily reach: 50,000 users; high average request rate: 500 req/s.</li>
                    <li>Large footprint: 32 CPU cores or 128 GB RAM; substantial data: 10,000 GB storage or outbound transfer.</li>
                    <li>Long processing time: 500 ms. Traffic rules use the hourly curve. Budget is shown for cost planning and does not change scores without prices.</li>
                  </ul>
                </div>
              </div>
            </details>
          </Panel>

          <Panel className="flex flex-col gap-3 p-5 md:p-6">
            <h2 className="font-heading text-lg font-semibold">Assumptions and verification</h2>
            <ul className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
              {readyAssessment.assumptions.map((assumption) => <li key={assumption} className="flex gap-2"><span className="text-accent">•</span>{assumption}</li>)}
            </ul>
          </Panel>
        </>
      ) : null}
    </div>
  )
}

function BestFit({ recommendations, label }: { recommendations: Recommendation[]; label: string }) {
  const first = recommendations[0]
  return (
    <Panel className="flex flex-col gap-4 border-accent/30 p-5 md:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">{label}</p>
      {!first ? <p className="text-sm text-muted-foreground">No fully compatible recommendation is available. Review the alternatives and their requirements below.</p> : <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-semibold">{recommendations.map((item) => item.name).join(' / ')}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{recommendations.length > 1 ? 'Tied compatible alternatives' : first.suitability}</p>
        </div>
        <Score score={first.score} />
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">{recommendations.length > 1 ? 'The available rules give these compatible alternatives the same score.' : first.supportingReasons[0] ?? first.compatibility}</p>
      </>}
    </Panel>
  )
}

function RecommendationDimension({ title, description, alternatives }: { title: string; description: string; alternatives: Recommendation[] }) {
  return (
    <section aria-label={`${title} comparison`} className="flex flex-col gap-4">
      <div>
        <h2 className="font-heading text-xl font-semibold">{title} comparison</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card/60">
        {alternatives.map((alternative) => (
          <article key={alternative.id} className="p-4 md:p-5">
            <div className="grid gap-4 md:grid-cols-[minmax(12rem,0.9fr)_minmax(12rem,1fr)_minmax(12rem,1.2fr)] md:items-center">
              <div className="flex items-center gap-3">
                <div>
                  <h3 className="font-heading text-base font-semibold">{alternative.name}</h3>
                  <p className="text-xs text-muted-foreground">{capitalize(alternative.compatibilityStatus)} · {alternative.suitability}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface/70" role="meter" aria-label={`${alternative.name} suitability`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={alternative.score}>
                  <span className="block h-full rounded-full bg-gradient-to-r from-primary to-accent" style={{ width: `${alternative.score}%` }} />
                </div>
                <span className="min-w-14 text-right font-mono text-sm text-accent">{alternative.score}/100</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <Metric label="Operations" value={alternative.operationalComplexity} />
                <Metric label="Control" value={alternative.infrastructureControl} />
              </div>
            </div>
            <details className="group mt-4 border-t border-border pt-3">
              <summary className="cursor-pointer list-none text-sm font-medium text-accent marker:hidden focus-visible:outline-2 focus-visible:outline-accent">
                <span className="group-open:hidden">View decision details</span><span className="hidden group-open:inline">Hide decision details</span>
              </summary>
              <div className="grid gap-x-8 gap-y-5 pt-4 lg:grid-cols-2">
                <p className="text-xs text-muted-foreground">Score: baseline {alternative.baselineScore} plus adjustments = {alternative.rawScore}. {alternative.rawScore !== alternative.score ? `The result is clamped to ${alternative.score} on the 0–100 scale.` : 'The score is within the 0–100 scale.'}</p>
                <DetailList title="Reasons supporting the score" items={alternative.supportingReasons} empty="No positive adjustments from the current workload rules." />
                <DetailList title="Reasons reducing the score" items={alternative.reducingReasons} empty="No negative adjustments from the current workload rules." />
                <DetailList title="Requirements this model can address" items={alternative.satisfies} />
                <DetailList title="Requirements it cannot guarantee" items={alternative.cannotSatisfy} />
                <DetailList title="Strengths" items={alternative.benefits} />
                <DetailList title="Limitations" items={alternative.limitations} />
                <DetailList title="Trade-offs" items={alternative.compromises} />
                <DetailList title="What could change this result" items={alternative.changesWhen} />
                <div className="flex flex-col gap-1 text-sm lg:col-span-2">
                  <h4 className="font-medium">Scalability and cost</h4>
                  <p className="leading-relaxed text-muted-foreground">{alternative.scalability} {alternative.costConsideration}</p>
                </div>
                <DetailList title="Workload fields influencing this score" items={alternative.influencedFields.map(humanizeField)} empty="Baseline score only; no workload rule changed this result." />
                <div className="flex flex-col gap-1 text-sm">
                  <h4 className="font-medium">Compatibility</h4>
                  <p className="leading-relaxed text-muted-foreground">{alternative.compatibility}</p>
                </div>
              </div>
            </details>
          </article>
        ))}
      </div>
    </section>
  )
}

function Score({ score }: { score: number }) {
  return <span className="rounded-lg border border-accent/30 bg-primary/10 px-3 py-2 text-right"><span className="block font-mono text-xl font-semibold text-accent">{score}</span><span className="text-[10px] uppercase tracking-wider text-muted-foreground">/ 100</span></span>
}

function DetailList({ title, items, empty }: { title: string; items: string[]; empty?: string }) {
  return <div className="flex flex-col gap-1.5 text-sm"><h4 className="font-medium">{title}</h4>{items.length ? <ul className="flex flex-col gap-1 text-muted-foreground">{items.map((item, index) => <li key={`${title}-${index}`} className="flex gap-2 leading-relaxed"><span className="text-accent">•</span>{item}</li>)}</ul> : <p className="text-muted-foreground">{empty ?? 'None identified from the supplied profile.'}</p>}</div>
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div><span className="block text-muted-foreground">{label}</span><span className="text-foreground">{value}</span></div>
}

function Input({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-0.5 text-foreground">{value}</dd></div>
}

function Notice({ title, body }: { title: string; body: string }) {
  return <div role="alert" className="flex items-start gap-3 rounded-2xl border border-destructive/35 bg-card/70 p-5 backdrop-blur-xl"><CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" /><div><h2 className="font-medium">{title}</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p><Link href="/app/workload" className="mt-3 inline-flex text-sm text-accent hover:underline">Review workload profile</Link></div></div>
}

function fmt(value: number) { return new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(value) }
function formatInr(value: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value) }
function capitalize(value: string) { return value.charAt(0).toUpperCase() + value.slice(1) }
function humanizeField(value: string) {
  const labels: Record<string, string> = {
    averageRequestsPerSecond: 'Average requests per second',
    hourlyRequestsPerSecond: 'Hourly requests per second',
    dailyActiveUsers: 'Daily active users',
    peakConcurrentUsers: 'Peak concurrent users',
    cpuCores: 'CPU cores',
    ramGb: 'RAM (GB)',
    storageGb: 'Storage (GB)',
    monthlyOutboundGb: 'Monthly outbound (GB)',
    monthlyBudgetInr: 'Monthly budget (INR)',
    osControl: 'OS-level control',
    dataSensitivity: 'Data sensitivity',
    campusDataResidency: 'Campus data residency',
  }
  return labels[value] ?? value.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`).replace(/^./, (letter) => letter.toUpperCase())
}
