import { ArrowRight, Coins, Cpu, Target } from 'lucide-react'
import Link from 'next/link'
import { SectionHeading } from './section-heading'

const CHAIN = [
  {
    icon: Coins,
    label: 'Spend',
    question: 'What are we paying for?',
    body: 'Every line of cloud spend, attributed to the service and team that generates it.',
  },
  {
    icon: Cpu,
    label: 'Usage',
    question: 'What are we actually using?',
    body: 'Real utilization across compute, storage and network, measured against what was provisioned.',
  },
  {
    icon: Target,
    label: 'Value',
    question: 'What does it deliver?',
    body: 'Cost tied to workload outcomes, so efficiency is judged by what infrastructure achieves.',
  },
]

const OUTCOMES = [
  { title: 'Like-for-like pricing', body: 'Equivalent configurations compared across providers and regions.' },
  { title: 'Early waste detection', body: 'Over-provisioning surfaced before it compounds month over month.' },
  { title: 'Budget-aware forecasts', body: 'Capacity plans connected directly to the budgets they affect.' },
  { title: 'One shared picture', body: 'Engineering and finance working from the same numbers.' },
]

export function EconomicsSection() {
  return (
    <section id="economics" data-section className="relative scroll-mt-28 px-6 py-32 md:py-44">
      <div className="mx-auto flex max-w-6xl flex-col gap-16 md:gap-20">
        <SectionHeading
          align="center"
          eyebrow="Economics"
          title={
            <>
              Infrastructure cost, <span className="text-gradient-sky">finally explained.</span>
            </>
          }
          description="STRATOS follows every dollar from invoice to outcome — connecting what you spend, what you use and what it delivers."
        />

        <ol className="relative grid gap-4 md:grid-cols-3 md:gap-0">
          <span
            aria-hidden="true"
            className="absolute top-12 right-[16.66%] left-[16.66%] hidden h-px bg-gradient-to-r from-primary/0 via-accent/60 to-primary/0 md:block"
          />
          {CHAIN.map((step) => {
            const Icon = step.icon
            return (
              <li key={step.label} data-reveal className="relative flex flex-col items-center gap-5 px-2 text-center md:px-6">
                <span className="relative z-10 flex size-24 items-center justify-center rounded-full border border-accent/30 bg-card shadow-[0_0_48px_-12px_rgb(0_213_255/0.5)]">
                  <span className="flex size-16 items-center justify-center rounded-full bg-primary/15 text-accent ring-1 ring-accent/25">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                </span>
                <div className="glass flex w-full flex-col gap-2 rounded-2xl p-6">
                  <span className="font-heading text-2xl font-bold text-foreground">{step.label}</span>
                  <span className="text-sm font-medium text-accent">{step.question}</span>
                  <p className="leading-relaxed text-muted-foreground">{step.body}</p>
                </div>
              </li>
            )
          })}
        </ol>

        <div className="glass flex flex-col overflow-hidden rounded-3xl">
          <ul className="grid sm:grid-cols-2 lg:grid-cols-4">
            {OUTCOMES.map((o) => (
              <li
                key={o.title}
                data-reveal
                className="flex flex-col gap-2 border-b border-border p-6 last:border-b-0 sm:[&:nth-child(odd)]:border-r sm:[&:nth-child(n+3)]:border-b-0 lg:border-b-0 lg:border-r lg:last:border-r-0 md:p-8"
              >
                <h3 className="font-heading text-lg font-semibold text-foreground">{o.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{o.body}</p>
              </li>
            ))}
          </ul>
          <div
            data-reveal
            className="flex flex-col items-start gap-5 border-t border-border bg-surface/30 p-6 sm:flex-row sm:items-center sm:justify-between md:px-8"
          >
            <p className="font-heading text-xl font-semibold text-balance text-foreground md:text-2xl">
              See where your infrastructure spend really goes.
            </p>
            <Link
              href="/app"
              className="group flex shrink-0 items-center gap-2 rounded-lg bg-gradient-to-b from-[#1aa0ff] to-primary px-6 py-3.5 text-base font-medium text-primary-foreground shadow-[0_0_32px_-6px_rgb(0_140_255/0.8),inset_0_1px_0_rgb(234_244_255/0.35)] ring-1 ring-accent/40 transition hover:shadow-[0_0_40px_-4px_rgb(0_213_255/0.75)]"
            >
              Get Started
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
