import { SectionHeading } from './section-heading'

const PRINCIPLES = [
  {
    title: 'See the whole system',
    body: 'A single, provider-neutral view of how your workloads behave across regions, clusters and clouds.',
  },
  {
    title: 'Decide before demand arrives',
    body: 'Forward-looking signals replace reactive scaling, so capacity is planned rather than scrambled for.',
  },
  {
    title: 'Act with clear reasoning',
    body: 'Every recommendation is explained, traceable and grounded in the workload it is meant to serve.',
  },
]

export function PlatformSection() {
  return (
    <section id="platform" data-section className="relative scroll-mt-28 px-6 py-32 md:py-44">
      <div className="mx-auto flex max-w-6xl flex-col gap-16">
        <SectionHeading
          eyebrow="Platform"
          title={
            <>
              A higher vantage point for <span className="text-gradient-sky">every infrastructure decision.</span>
            </>
          }
          description="STRATOS sits above your cloud footprint and turns raw infrastructure activity into understanding — what is running, what it will need next, and what it should cost."
        />

        <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-3">
          {PRINCIPLES.map((p) => (
            <article key={p.title} data-reveal className="flex flex-col gap-3 bg-card/80 p-8 backdrop-blur-xl">
              <h3 className="font-heading text-xl font-semibold text-foreground">{p.title}</h3>
              <p className="leading-relaxed text-muted-foreground">{p.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
