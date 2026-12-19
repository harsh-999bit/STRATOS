import { ArrowRight } from 'lucide-react'

export function Hero() {
  return (
    <section
      id="top"
      data-hero
      className="relative flex min-h-svh flex-col items-center justify-center px-6 pt-28 pb-20 text-center"
    >
      <div data-hero-content className="flex max-w-4xl flex-col items-center gap-7">
        <p
          data-hero-item
          className="glass flex items-center gap-2.5 rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-[0.14em] text-[#bfe9ff] ring-1 ring-accent/25"
        >
          <span className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_2px_rgb(0_213_255/0.8)]" aria-hidden="true" />
          Enterprise Cloud Intelligence
        </p>

        <h1 className="font-heading text-5xl leading-[1.02] font-bold tracking-tight text-balance text-shadow-soft sm:text-6xl md:text-7xl lg:text-[5.5rem]">
          <span data-hero-item className="block text-foreground">
            Intelligence Above
          </span>
          <span data-hero-item className="text-gradient-sky block pb-2">
            Infrastructure.
          </span>
        </h1>

        <p
          data-hero-item
          className="max-w-xl text-lg leading-relaxed text-pretty text-foreground/80 text-shadow-soft md:text-xl"
        >
          Understand workloads. Predict demand. Make smarter infrastructure decisions.
        </p>

        <div data-hero-item className="flex flex-col items-center gap-4 sm:flex-row">
          <a
            href="#platform"
            className="group flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#1aa0ff] to-primary px-6 py-3.5 text-base font-medium text-primary-foreground shadow-[0_0_32px_-6px_rgb(0_140_255/0.8),inset_0_1px_0_rgb(234_244_255/0.35)] ring-1 ring-accent/40 transition hover:shadow-[0_0_40px_-4px_rgb(0_213_255/0.75),inset_0_1px_0_rgb(234_244_255/0.35)]"
          >
            Explore Platform
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </a>
          <a
            href="#how-it-works"
            className="glass rounded-lg px-6 py-3.5 text-base font-medium text-foreground transition hover:bg-surface/60"
          >
            Discover How It Works
          </a>
        </div>

        <p data-hero-item className="text-sm text-muted-foreground text-shadow-soft">
          Workload Prediction · Multi-Cloud Optimization
        </p>
      </div>
    </section>
  )
}
