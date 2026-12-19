import { SectionHeading } from './section-heading'

const STEPS = [
  {
    title: 'Connect',
    body: 'Link cloud accounts and clusters through read-only access. STRATOS observes; it never changes your environment on its own.',
  },
  {
    title: 'Understand',
    body: 'Workloads are profiled and grouped by behaviour, revealing how resources are actually consumed over time.',
  },
  {
    title: 'Predict',
    body: 'Demand models project future capacity needs and highlight where current allocation will fall short or overshoot.',
  },
  {
    title: 'Decide',
    body: 'Explained recommendations and cross-cloud comparisons give teams a confident, reviewable path forward.',
  },
]

export function HowItWorksSection() {
  return (
    <section id="how-it-works" data-section className="relative scroll-mt-28 px-6 py-32 md:py-44">
      <div className="mx-auto grid max-w-6xl gap-16 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
        <div className="lg:sticky lg:top-36 lg:self-start">
          <SectionHeading
            eyebrow="How It Works"
            title="From raw signals to clear decisions."
            description="A four-stage flow designed to fit alongside the tools and processes your teams already use."
          />
        </div>

        <ol className="relative flex flex-col gap-6 before:absolute before:top-2 before:bottom-2 before:left-[1.1875rem] before:w-px before:bg-gradient-to-b before:from-accent/60 before:via-primary/30 before:to-transparent">
          {STEPS.map((step, i) => (
            <li key={step.title} data-reveal className="relative flex gap-6">
              <span className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border border-accent/40 bg-card font-heading text-sm font-semibold text-accent">
                {i + 1}
              </span>
              <div className="glass flex flex-1 flex-col gap-2 rounded-2xl p-6">
                <h3 className="font-heading text-xl font-semibold text-foreground">{step.title}</h3>
                <p className="leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
