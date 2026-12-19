import { Activity, Gauge, Layers, Scale, TrendingUp } from 'lucide-react'
import { SectionHeading } from './section-heading'

const CAPABILITIES = [
  {
    icon: Activity,
    title: 'Workload Understanding',
    body: 'Profile compute, memory, storage and network behaviour to understand what each workload truly requires.',
  },
  {
    icon: TrendingUp,
    title: 'Demand Prediction',
    body: 'Anticipate infrastructure demand from historical patterns and seasonality before it reaches production.',
  },
  {
    icon: Scale,
    title: 'Cloud Cost Comparison',
    body: 'Compare equivalent configurations across providers and regions on a like-for-like basis.',
  },
  {
    icon: Layers,
    title: 'Infrastructure Recommendation',
    body: 'Receive right-fit instance, architecture and placement recommendations matched to workload profiles.',
  },
  {
    icon: Gauge,
    title: 'Resource Optimization',
    body: 'Identify idle, oversized and misaligned resources, and reclaim capacity without compromising reliability.',
  },
]

export function CapabilitiesSection() {
  return (
    <section id="capabilities" data-section className="relative scroll-mt-28 px-6 py-32 md:py-44">
      <div className="mx-auto flex max-w-6xl flex-col gap-16">
        <SectionHeading
          eyebrow="Capabilities"
          title="Five disciplines. One intelligence layer."
          description="Each capability works on its own and compounds when combined — giving teams a continuous, shared understanding of their infrastructure."
        />

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-6">
          {CAPABILITIES.map((c, i) => {
            const Icon = c.icon
            return (
              <article
                key={c.title}
                data-reveal
                className={`glass flex flex-col gap-5 rounded-2xl p-7 lg:col-span-2 ${
                  i === 3 ? 'lg:col-start-2' : ''
                } ${i === 4 ? 'md:col-span-2 lg:col-span-2' : ''}`}
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-accent ring-1 ring-accent/25">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-2">
                  <h3 className="font-heading text-lg font-semibold text-foreground">{c.title}</h3>
                  <p className="leading-relaxed text-muted-foreground">{c.body}</p>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
