'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { PageHeader, Panel, primaryButton, secondaryButton } from '@/components/app/page-header'
import { ScenarioSaveForm } from '@/components/app/scenarios/scenario-save-form'
import { formatInr } from '@/lib/costs'
import { useActiveWorkload } from '@/lib/workload/use-active-workload'
import {
  DEFAULT_VM_PROFILE, VM_PROFILES, simulateWorkload, TARGET_UTILIZATION,
  type SimulationResult, type StrategyResult, type VmProfileName,
} from '@/lib/simulator'

const number = (value: number) => new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value)
const hourLabel = (hour: number) => `${String(hour).padStart(2, '0')}:00`

export function SimulatorWorkspace() {
  const { ready, workload, error } = useActiveWorkload()
  const [profile, setProfile] = useState<VmProfileName>(DEFAULT_VM_PROFILE)
  const outcome = workload ? simulateWorkload(workload, profile) : null
  return <div className="flex flex-col gap-8">
    <PageHeader crumb="Elasticity Simulator" title="Elasticity Simulator"
      eyebrow={<p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Predict</p>}
      description="Simulate fixed and elastic IaaS capacity across the active workload’s 24-hour traffic profile."
      actions={<Link href="/app/workload" className={secondaryButton}>Workload Builder</Link>} />
    <Panel className="flex flex-col gap-3 p-5 md:p-6">
      <label htmlFor="simulator-vm-profile" className="font-heading text-lg font-semibold">VM profile</label>
      <select id="simulator-vm-profile" value={profile}
        onChange={(event) => {
          const selected = VM_PROFILES.find((item) => item.name === event.target.value)
          if (selected) setProfile(selected.name)
        }}
        aria-describedby="simulator-vm-profile-help"
        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus-visible:outline-accent sm:max-w-xs">
        {VM_PROFILES.map((item) => <option key={item.name} value={item.name}>
          {item.name} · {number(item.capacityRps)} req/s · {formatInr(item.ratePerHour)}/hour
        </option>)}
      </select>
      <p id="simulator-vm-profile-help" className="text-sm text-muted-foreground">VM size stays fixed throughout the simulation. Autoscaling changes the instance count, and changing this profile recalculates both strategies.</p>
    </Panel>
    {!ready ? <p role="status" className="text-sm text-muted-foreground">Loading active workload…</p> : null}
    {ready && error ? <Panel className="p-5"><p role="alert" className="text-destructive">{error}</p></Panel> : null}
    {ready && !error && !workload ? <Panel className="flex flex-col items-start gap-4 p-6 md:p-8">
      <h2 className="font-heading text-2xl font-semibold">Start with a workload</h2>
      <p className="text-sm text-muted-foreground">Save and activate a workload with a 24-hour traffic profile to run the simulation.</p>
      <Link href="/app/workload" className={primaryButton}>Open Workload Builder <ArrowRight className="size-4" /></Link>
    </Panel> : null}
    {outcome?.status === 'invalid' ? <Panel className="p-5"><p role="alert" className="text-destructive">{outcome.errors.join(' ')}</p></Panel> : null}
    {workload && outcome?.status === 'ready' ? <SimulationView result={outcome.result} name={workload.name} /> : null}
    {workload && outcome?.status === 'ready' ? <ScenarioSaveForm key={`${workload.id}-${profile}`} workload={workload} initialProfile={profile} /> : null}
  </div>
}

function SimulationView({ result, name }: { result: SimulationResult; name: string }) {
  const { fixed, elastic, comparison, vm } = result
  const difference = comparison.costDifference
  return <>
    <Panel className="flex flex-col gap-3 p-5 md:p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Active workload</p>
      <h2 className="font-heading text-xl font-semibold">{name}</h2>
      <p className="text-sm text-muted-foreground">{vm.name} VM · {number(vm.capacityRps)} req/s per instance · {formatInr(vm.ratePerHour)}/hour · Peak {number(result.peakDemand)} req/s</p>
      <p className="text-sm leading-relaxed text-muted-foreground">Target utilization is {TARGET_UTILIZATION * 100}%. A breach occurs only when demand exceeds physical capacity. Elastic starts with one instance and applies each decision at the next hour. Scale-down immediately sets the next hour’s count to the current hour’s target, with a minimum of one.</p>
    </Panel>
    <section className="flex flex-col gap-4">
      <h2 className="font-heading text-xl font-semibold">24-hour strategy comparison</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <StrategySummary title="Fixed peak" strategy={fixed} />
        <StrategySummary title="Elastic" strategy={elastic} />
      </div>
      <Panel className="flex flex-col gap-2 p-5 md:p-6">
        <h3 className="font-heading text-lg font-semibold">Cost and capacity difference</h3>
        <p className="text-sm">{difference > 0
          ? `Elastic saves ${formatInr(difference)}${comparison.savingsPercent === null ? '' : ` (${number(comparison.savingsPercent)}%)`} over 24 hours.`
          : difference < 0
            ? `Elastic costs ${formatInr(-difference)} more${comparison.savingsPercent === null ? '' : ` (${number(-comparison.savingsPercent)}%)`} over 24 hours.`
            : 'Both strategies have the same 24-hour compute cost.'}</p>
        <p className="text-sm text-muted-foreground">Fixed minus elastic · {number(comparison.instanceHourDifference)} instance-hours · {number(comparison.wasteDifference)} over-provisioned instance-hours. Elastic has {elastic.breachCount} SLA breach(es) across {elastic.breachHours} hour(s).</p>
      </Panel>
    </section>
    <Panel className="flex flex-col gap-5 p-5 md:p-6">
      <h2 className="font-heading text-xl font-semibold">Traffic and instance timeline</h2>
      <Timeline title="Incoming traffic" series={[{ label: 'Requests per second', values: fixed.hours.map((h) => h.incomingRps), color: '#00d5ff' }]} unit="req/s" />
      <Timeline title="Active instances" series={[
        { label: 'Fixed', values: fixed.hours.map((h) => h.activeInstances), color: '#008cff' },
        { label: 'Elastic', values: elastic.hours.map((h) => h.activeInstances), color: '#00d5ff' },
      ]} unit="instances" stepped />
    </Panel>
    <Panel className="flex flex-col gap-4 p-5 md:p-6">
      <h2 className="font-heading text-xl font-semibold">Scaling events</h2>
      {!elastic.actions.length ? <p className="text-sm text-muted-foreground">No elastic scaling events.</p> :
        <ul className="flex flex-col divide-y divide-border text-sm">{elastic.actions.map(({ triggeredHour, action }) =>
          <li key={triggeredHour} className="flex flex-wrap justify-between gap-2 py-2">
            <span>{hourLabel(triggeredHour)} · Scale {action.type} from {action.from} to {action.to}</span>
            <span className="text-muted-foreground">Effective {hourLabel(action.effectiveHour)}</span>
          </li>)}</ul>}
    </Panel>
    <Panel className="flex flex-col gap-4 p-5 md:p-6">
      <h2 className="font-heading text-xl font-semibold">SLA breaches</h2>
      {!fixed.breaches.length && !elastic.breaches.length ? <p className="text-sm text-muted-foreground">Neither strategy exceeded physical capacity.</p> : null}
      {([['Fixed peak', fixed], ['Elastic', elastic]] as const).map(([title, strategy]) => strategy.breaches.length ? (
        <div key={title} className="flex flex-col gap-2">
          <h3 className="font-medium">{title}</h3>
          <ul className="flex flex-col divide-y divide-border text-sm text-muted-foreground">{strategy.breaches.map((breach) =>
            <li key={breach.hour} className="py-2">{breach.label} · Demand {number(breach.demandRps)} req/s · Capacity {number(breach.capacityRps)} req/s · Shortfall {number(breach.shortfallRps)} req/s</li>)}</ul>
        </div>) : null)}
    </Panel>
    <Panel className="flex flex-col gap-4 p-5 md:p-6">
      <h2 className="font-heading text-xl font-semibold">Hourly breakdown</h2>
      <HourlyTable title="Fixed peak" strategy={fixed} />
      <HourlyTable title="Elastic" strategy={elastic} />
    </Panel>
  </>
}

function StrategySummary({ title, strategy }: { title: string; strategy: StrategyResult }) {
  const averageUtilization = strategy.hours.reduce((sum, hour) => sum + hour.utilizationPercent, 0) / strategy.hours.length
  const idleInstanceHours = strategy.hours.reduce((sum, hour) =>
    sum + hour.activeInstances * Math.max(0, 1 - hour.utilizationPercent / 100), 0)
  return <Panel className="flex flex-col gap-3 p-5 md:p-6">
    <h3 className="font-heading text-lg font-semibold">{title}</h3>
    <p className="font-mono text-2xl text-accent">{formatInr(strategy.computeCost)}</p>
    <p className="text-xs text-muted-foreground">Simulated 24-hour compute expenditure</p>
    <dl className="grid grid-cols-2 gap-3 text-sm">
      <Metric label="Instance-hours" value={number(strategy.instanceHours)} />
      <Metric label="Average utilization" value={`${number(averageUtilization)}%`} />
      <Metric label="Idle capacity in instance-hours" value={number(idleInstanceHours)} />
      <Metric label="Over-provisioned instance-hours" value={number(strategy.overProvisionedInstanceHours)} />
      <Metric label="SLA breaches" value={number(strategy.breachCount)} />
      <Metric label="Breach hours" value={number(strategy.breachHours)} />
    </dl>
  </Panel>
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 font-medium">{value}</dd></div>
}

function Timeline({ title, series, unit, stepped = false }: {
  title: string; series: { label: string; values: number[]; color: string }[]; unit: string; stepped?: boolean
}) {
  const max = Math.max(1, ...series.flatMap((item) => item.values))
  const x = (i: number) => 36 + i / 23 * 650
  const y = (value: number) => 134 - value / max * 112
  const path = (values: number[]) => values.map((value, i) => i === 0 ? `M ${x(i)} ${y(value)}`
    : stepped ? `H ${x(i)} V ${y(value)}` : `L ${x(i)} ${y(value)}`).join(' ')
  return <div className="flex flex-col gap-2">
    <h3 className="text-sm font-medium">{title} ({unit})</h3>
    <svg viewBox="0 0 720 160" role="img" aria-label={`${title} over 24 hours, maximum ${number(max)} ${unit}`} className="w-full rounded-xl border border-border bg-background/35">
      {[0, 0.5, 1].map((fraction) => <g key={fraction}>
        <line x1="36" x2="686" y1={y(max * fraction)} y2={y(max * fraction)} stroke="currentColor" opacity=".12" />
        <text x="32" y={y(max * fraction) + 3} textAnchor="end" fontSize="9" fill="currentColor">{number(max * fraction)}</text>
      </g>)}
      {series.map((item) => <path key={item.label} d={path(item.values)} fill="none" stroke={item.color} strokeWidth="2.5" strokeLinejoin="round" />)}
      {[0, 6, 12, 18, 23].map((hour) => <text key={hour} x={x(hour)} y="151" fontSize="10" fill="currentColor" textAnchor="middle">{hourLabel(hour)}</text>)}
    </svg>
    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">{series.map((item) =>
      <span key={item.label} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: item.color }} />{item.label}</span>)}</div>
  </div>
}

function HourlyTable({ title, strategy }: { title: string; strategy: StrategyResult }) {
  return <details className="rounded-xl border border-border p-3">
    <summary className="cursor-pointer text-sm font-medium text-accent">{title} · 24 hourly entries</summary>
    <div className="mt-3 overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left text-xs">
        <thead className="text-muted-foreground"><tr>
          {['Hour', 'Demand RPS', 'Required', 'Active', 'Capacity RPS', 'Utilization', 'Cost', 'Action', 'SLA'].map((label) => <th key={label} className="px-3 py-2 font-medium">{label}</th>)}
        </tr></thead>
        <tbody>{strategy.hours.map((hour) => <tr key={hour.hour} className="border-t border-border">
          <th scope="row" className="px-3 py-2 font-medium">{hour.label}</th>
          {[number(hour.incomingRps), hour.requiredInstances, hour.activeInstances, number(hour.capacityRps), `${number(hour.utilizationPercent)}%`, formatInr(hour.computeCost),
            hour.action ? `${hour.action.type} → ${hour.action.to} at ${hourLabel(hour.action.effectiveHour)}` : 'None',
            hour.breach ? `Breach · ${number(hour.shortfallRps)} RPS short` : 'Within capacity'].map((value, i) => <td key={i} className="px-3 py-2 text-muted-foreground">{value}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </details>
}
