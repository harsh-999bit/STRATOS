'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PageHeader, Panel, primaryButton, secondaryButton } from '@/components/app/page-header'
import { ScenarioSaveForm } from '@/components/app/scenarios/scenario-save-form'
import { useActiveWorkload } from '@/lib/workload/use-active-workload'
import type { SavedWorkload } from '@/lib/workload'
import {
  CLOUDWISE_RATE_CARD, compareCosts, costInputFromWorkload, estimateCosts, formatInr,
  type CostCharge, type CostOption, type ResourceAssumptions, type ResourcePricing,
} from '@/lib/costs'

const unknownPricing: ResourceAssumptions = { storage: 'unknown', transfer: 'unknown' }

export function CostWorkspace() {
  const { ready, workload, error } = useActiveWorkload()
  return <CostContent key={workload?.id ?? 'no-workload'} ready={ready} workload={workload} error={error} />
}

function CostContent({ ready, workload, error }: { ready: boolean; workload: SavedWorkload | null; error: string | null }) {
  const [users, setUsers] = useState('')
  const [saas, setSaas] = useState<ResourceAssumptions>(unknownPricing)
  const [onPrem, setOnPrem] = useState<ResourceAssumptions>(unknownPricing)
  const input = workload ? costInputFromWorkload(workload, {
    saasBillableUsers: users.trim() === '' ? null : /^\d+$/.test(users.trim()) ? Number(users.trim()) : NaN,
    resourceAssumptions: { saas, onPrem },
  }) : null
  const estimate = input ? estimateCosts(input) : null
  const comparison = estimate?.status === 'ready' ? compareCosts(estimate.options) : null
  const lowest = comparison?.cheapest[0]?.total

  return (
    <div className="flex flex-col gap-8">
      <PageHeader crumb="Cost Intelligence" title="Cost Intelligence"
        eyebrow={<p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Optimize</p>}
        description="Compare monthly CloudWise infrastructure costs using the active workload and the official rate card."
        actions={<Link href="/app/workload" className={secondaryButton}>Workload Builder</Link>} />
      {!ready ? <p role="status" className="text-sm text-muted-foreground">Loading active workload…</p> : null}
      {ready && error ? <Panel className="p-5"><p role="alert" className="text-destructive">{error}</p></Panel> : null}
      {ready && !error && !workload ? (
        <Panel className="flex flex-col items-start gap-4 p-6 md:p-8">
          <h2 className="font-heading text-2xl font-semibold">Start with a workload</h2>
          <p className="text-sm text-muted-foreground">Save and activate a workload to calculate monthly infrastructure costs.</p>
          <Link href="/app/workload" className={primaryButton}>Open Workload Builder <ArrowRight className="size-4" /></Link>
        </Panel>
      ) : null}
      {workload ? (
        <>
          <Panel className="flex flex-col gap-3 p-5 md:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Active workload</p>
            <h2 className="font-heading text-xl font-semibold">{workload.name}</h2>
            {input ? <p className="text-sm text-muted-foreground">
              {input.peakRps.toLocaleString('en-IN')} peak req/s · {input.storageGb.toLocaleString('en-IN')} GB storage · {input.monthlyOutboundGb.toLocaleString('en-IN')} GB outbound/month · {input.monthlyBudgetInr === null ? 'Budget not assigned' : `${formatInr(input.monthlyBudgetInr)} monthly budget`}
            </p> : <p role="alert" className="text-destructive">The workload traffic, resources or budget are invalid. Review the profile in Workload Builder.</p>}
            <p className="text-xs text-muted-foreground">Peak demand comes from the 24 hourly values. Provisioned instances are billed for the full {CLOUDWISE_RATE_CARD.monthHours}-hour month. Capacity sizing uses request rate. The rate card supplies no CPU or memory limits.</p>
          </Panel>
          <Panel className="flex flex-col gap-4 p-5 md:p-6">
            <h2 className="font-heading text-lg font-semibold">Pricing assumptions</h2>
            <p className="text-sm text-muted-foreground">CloudWise provides resource rates without specifying separate charges for SaaS or on-premise. Set the applicable terms to complete those totals. These settings apply to this comparison.</p>
            <label className="flex max-w-sm flex-col gap-1.5 text-sm">
              <span className="font-medium">SaaS billable users per month</span>
              <input type="text" inputMode="numeric" value={users} onChange={(event) => setUsers(event.target.value)}
                aria-invalid={estimate?.status === 'ready' && Boolean(estimate.subscriberError)}
                aria-describedby="subscriber-help"
                placeholder="Enter subscription count" className="rounded-lg border border-border bg-background/60 px-3 py-2" />
              <span id="subscriber-help" className={estimate?.status === 'ready' && estimate.subscriberError ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}>
                {estimate?.status === 'ready' && estimate.subscriberError ? estimate.subscriberError : 'Daily active users do not establish the number of paid subscriptions.'}
              </span>
            </label>
            <div className="grid gap-5 lg:grid-cols-2">
              <PricingFields title="SaaS resource charges" value={saas} onChange={setSaas} />
              <PricingFields title="On-premise resource charges" value={onPrem} onChange={setOnPrem} />
            </div>
            <p className="text-xs text-muted-foreground">IaaS and PaaS estimates apply the CloudWise storage and outbound rates to the workload quantities. No subscription inclusions are assumed.</p>
          </Panel>
          {estimate?.status === 'invalid' ? <p role="alert" className="text-destructive">{estimate.errors.join(' ')}</p> : null}
          {estimate?.status === 'ready' && comparison ? (
            <>
              <Panel className="flex flex-col gap-3 p-5 md:p-6">
                <h2 className="font-heading text-lg font-semibold">Monthly comparison</h2>
                {comparison.completeCount ? <>
                  <p className="text-sm"><span className="text-accent">Lowest priced</span> · {comparison.cheapest.map((option) => option.name).join(', ')} · {formatInr(comparison.cheapest[0].total!)}</p>
                  <p className="text-sm"><span className="text-accent">Highest priced</span> · {comparison.mostExpensive.map((option) => option.name).join(', ')} · {formatInr(comparison.mostExpensive[0].total!)}</p>
                  <p className="text-sm text-muted-foreground">Monthly difference {formatInr(comparison.spread!)}. {comparison.completeCount} of 5 options have complete totals.</p>
                </> : <p className="text-sm text-muted-foreground">Complete the pricing assumptions to compare totals.</p>}
                <CostComparisonChart options={estimate.options} />
              </Panel>
              <section className="flex flex-col gap-4" aria-label="Infrastructure cost options">
                <h2 className="font-heading text-xl font-semibold">Infrastructure options</h2>
                {estimate.options.map((option) => (
                  <CostOptionPanel key={option.id} option={option} lowest={lowest ?? null} />
                ))}
              </section>
              {input && !estimate.subscriberError ? <ScenarioSaveForm key={workload.id} workload={workload} costSettings={{
                saasBillableUsers: input.saasBillableUsers, resourceAssumptions: input.resourceAssumptions,
              }} /> : null}
            </>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

function CostComparisonChart({ options }: { options: CostOption[] }) {
  const maximum = Math.max(0, ...options.map((option) => option.total ?? 0))
  return <figure className="mt-3 flex flex-col gap-3">
    <figcaption className="text-xs text-muted-foreground">Complete monthly totals in INR</figcaption>
    {options.map((option) => <div key={option.id} className="grid gap-1 sm:grid-cols-[9rem_1fr_9rem] sm:items-center">
      <span className="text-sm">{option.name}</span>
      <div className="h-3 overflow-hidden rounded-full bg-surface/70" aria-hidden="true">
        <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
          style={{ width: `${maximum && option.total !== null ? option.total / maximum * 100 : 0}%` }} />
      </div>
      <span className="font-mono text-xs text-muted-foreground sm:text-right">{option.total === null ? 'Incomplete' : formatInr(option.total)}</span>
    </div>)}
  </figure>
}

function PricingFields({ title, value, onChange }: {
  title: string; value: ResourceAssumptions; onChange: (value: ResourceAssumptions) => void
}) {
  return <fieldset className="flex flex-col gap-2 rounded-xl border border-border p-4">
    <legend className="px-1 text-sm font-medium">{title}</legend>
    {(['storage', 'transfer'] as const).map((field) => (
      <label key={field} className="flex flex-col gap-1 text-sm">
        <span>{field === 'storage' ? 'Storage' : 'Outbound transfer'}</span>
        <select value={value[field]} onChange={(event) => onChange({ ...value, [field]: event.target.value as ResourcePricing })}
          className="rounded-lg border border-border bg-background/80 px-3 py-2">
          <option value="unknown">Unconfirmed</option>
          <option value="rate-card">Apply CloudWise rate</option>
          <option value="not-separately-billed">Assume no separate charge</option>
        </select>
      </label>
    ))}
  </fieldset>
}

function CostOptionPanel({ option, lowest }: { option: CostOption; lowest: number | null }) {
  const status = option.budgetStatus
  return <Panel className="flex flex-col gap-4 p-5 md:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h3 className="font-heading text-lg font-semibold">{option.name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{option.capacity}</p>
      </div>
      <div className="text-right">
        <p className="font-mono text-xl text-accent">{option.total === null ? 'Unresolved' : formatInr(option.total)}</p>
        <p className="text-xs text-muted-foreground">Monthly total</p>
      </div>
    </div>
    <div className="grid gap-3 md:grid-cols-3">
      <Charge label={option.id === 'saas' ? 'Subscription' : option.id === 'on-prem' ? 'Server cost' : 'Compute'} charge={option.compute} />
      <Charge label="Storage" charge={option.storage} />
      <Charge label="Outbound transfer" charge={option.transfer} />
    </div>
    <div className="flex flex-col gap-1 border-t border-border pt-3 text-sm text-muted-foreground">
      {option.total === null ? <p>Known subtotal {formatInr(option.knownSubtotal)}. Unconfirmed charges prevent a complete total.</p> : null}
      <p>{status === 'unassigned' ? 'No budget assigned.' : status === 'unresolved' ? 'Budget comparison awaits a complete total.' : status === 'at' ? 'At budget.' : `${formatInr(option.budgetDifference!)} ${status === 'under' ? 'under' : 'over'} budget.`}</p>
      {option.total !== null && lowest !== null ? <p>{option.total === lowest ? 'Lowest complete total.' : `${formatInr(option.total - lowest)} more than the lowest complete total.`}</p> : null}
      {option.warnings.map((warning) => <p key={warning}>{warning}</p>)}
    </div>
  </Panel>
}

function Charge({ label, charge }: { label: string; charge: CostCharge }) {
  return <div className="rounded-xl border border-border bg-background/30 p-3">
    <p className="text-xs text-muted-foreground">{label}</p>
    <p className="mt-1 font-mono text-sm text-foreground">{charge.amount === null ? 'Unconfirmed' : formatInr(charge.amount)}</p>
    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{charge.explanation}</p>
    {charge.components?.map((part) => <p key={part.label} className="mt-1 text-xs text-muted-foreground">{part.label} · {formatInr(part.amount)}</p>)}
  </div>
}
