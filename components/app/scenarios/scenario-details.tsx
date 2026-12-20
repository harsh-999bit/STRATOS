import { formatInr } from '@/lib/costs'
import { scenarioRows } from '@/lib/scenarios/presentation'
import type { Scenario } from '@/lib/scenarios/types'
import { Panel } from '@/components/app/page-header'

export function ScenarioDetails({ scenario }: { scenario: Scenario }) {
  const { snapshot } = scenario
  return <div className="flex flex-col gap-5">
    {scenarioRows(snapshot).map((section) => <Panel key={section.title} className="p-5 md:p-6">
      <h2 className="mb-4 font-heading text-xl font-semibold">{section.title}</h2>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {section.rows.map((row) => <div key={row.label}>
          <dt className="text-xs text-muted-foreground">{row.label}</dt>
          <dd className="mt-1 break-words text-sm">{row.value}</dd>
        </div>)}
      </dl>
    </Panel>)}
    <Panel className="flex flex-col gap-3 p-5 md:p-6">
      <h2 className="font-heading text-xl font-semibold">Recommendation reasoning</h2>
      {[...snapshot.recommendations.serviceModels, ...snapshot.recommendations.deploymentModels].map((item) =>
        <details key={item.id} className="rounded-lg border border-border p-3">
          <summary className="cursor-pointer text-sm font-medium text-accent">{item.name} · {item.score}/100</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {[...item.supportingReasons, ...item.reducingReasons, ...item.compatibilityReasons].map((reason, i) => <li key={i}>{reason}</li>)}
          </ul>
        </details>)}
    </Panel>
    <Panel className="flex flex-col gap-3 p-5 md:p-6">
      <h2 className="font-heading text-xl font-semibold">Cost breakdown details</h2>
      {snapshot.costs.options.map((option) => <details key={option.id} className="rounded-lg border border-border p-3">
        <summary className="cursor-pointer text-sm font-medium text-accent">{option.name}</summary>
        <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
          {(['compute', 'storage', 'transfer'] as const).map((key) => <li key={key}>
            {key}: {option[key].amount === null ? 'Unresolved' : formatInr(option[key].amount)} · {option[key].explanation}
            {option[key].components?.map((part) => <p key={part.label} className="ml-3">{part.label} · {formatInr(part.amount)}</p>)}
          </li>)}
          {option.warnings.map((warning) => <li key={warning}>{warning}</li>)}
        </ul>
      </details>)}
    </Panel>
    <Panel className="p-5 md:p-6">
      <details>
        <summary className="cursor-pointer font-medium text-accent">24-hour workload traffic</summary>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-sm sm:grid-cols-6">
          {snapshot.workload.hourlyRequestsPerSecond.map((rps, hour) => <div key={hour}>
            <dt className="text-muted-foreground">{String(hour).padStart(2, '0')}:00</dt><dd>{rps} RPS</dd>
          </div>)}
        </dl>
      </details>
    </Panel>
    {snapshot.simulation ? <Panel className="flex flex-col gap-3 p-5 md:p-6">
      <h2 className="font-heading text-xl font-semibold">Simulation SLA breaches</h2>
      {(['fixed', 'elastic'] as const).map((strategy) => <div key={strategy} className="text-sm">
        <h3 className="font-medium capitalize">{strategy}</h3>
        {snapshot.simulation![strategy].breaches.length ? <ul className="list-disc pl-5 text-muted-foreground">
          {snapshot.simulation![strategy].breaches.map((b) => <li key={b.hour}>{b.label} · {b.demandRps} RPS demand · {b.capacityRps} capacity · {b.shortfallRps} short</li>)}
        </ul> : <p className="text-muted-foreground">No breaches</p>}
      </div>)}
    </Panel> : null}
  </div>
}

export function ScenarioComparison({ left, right }: { left: Scenario; right: Scenario }) {
  const a = scenarioRows(left.snapshot)
  const b = scenarioRows(right.snapshot)
  return <div className="flex flex-col gap-4">
    {a.map((section, index) => {
      const other = new Map(b[index].rows.map((row) => [row.label, row.value]))
      const labels = [...new Set([...section.rows.map((row) => row.label), ...other.keys()])]
      const first = new Map(section.rows.map((row) => [row.label, row.value]))
      return <Panel key={section.title} className="p-4 md:p-6">
        <h3 className="mb-3 font-heading text-lg font-semibold">{section.title}</h3>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead><tr className="text-muted-foreground"><th className="p-2">Metric</th><th className="p-2">{left.name}</th><th className="p-2">{right.name}</th></tr></thead>
          <tbody>{labels.map((label) => {
            const x = first.get(label) ?? 'Not saved'
            const y = other.get(label) ?? 'Not saved'
            return <tr key={label} className="border-t border-border">
              <th scope="row" className="p-2 font-medium">{label}</th>
              <td className={`p-2 ${x !== y ? 'text-accent' : ''}`}>{x}</td>
              <td className={`p-2 ${x !== y ? 'text-accent' : ''}`}>{y}</td>
            </tr>
          })}</tbody>
        </table></div>
      </Panel>
    })}
  </div>
}
