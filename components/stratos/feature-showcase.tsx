'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CostVisual, ElasticityVisual, InfrastructureVisual, WorkloadVisual } from './feature-visuals'

gsap.registerPlugin(ScrollTrigger)

const FEATURES = [
  {
    id: 'workload',
    href: '/app/workload',
    label: 'Workload Intelligence',
    title: 'Understand Your Workload.',
    description:
      'Define application demand, traffic patterns, storage requirements and performance expectations.',
    Visual: WorkloadVisual,
  },
  {
    id: 'infrastructure',
    href: '/app/recommendations',
    label: 'Infrastructure Recommendations',
    title: 'Find Your Ideal Infrastructure.',
    description: 'Discover the right cloud service model and deployment architecture based on your workload.',
    Visual: InfrastructureVisual,
  },
  {
    id: 'cost',
    href: '/app/costs',
    label: 'Cost Intelligence',
    title: 'See Beyond the Price.',
    description:
      'Compare infrastructure costs, understand resource utilization and discover opportunities to reduce spending.',
    Visual: CostVisual,
  },
  {
    id: 'elasticity',
    href: '/app/simulator',
    label: 'Elasticity Intelligence',
    title: 'Predict. Scale. Optimize.',
    description:
      'Simulate 24-hour traffic patterns, observe scaling decisions and understand infrastructure efficiency.',
    Visual: ElasticityVisual,
  },
]

const HIDDEN = { autoAlpha: 0, y: 60, filter: 'blur(10px)' }
const SHOWN = { autoAlpha: 1, y: 0, filter: 'blur(0px)' }

function visualDetails(panel: HTMLElement) {
  const tl = gsap.timeline()
  const bars = panel.querySelectorAll('[data-bar]')
  const fills = panel.querySelectorAll('[data-fill]')
  const lines = panel.querySelectorAll<SVGPathElement>('[data-line]')
  const areas = panel.querySelectorAll('[data-area]')
  const instances = panel.querySelectorAll('[data-instance]')

  if (bars.length) {
    tl.fromTo(bars, { scaleY: 0.08 }, { scaleY: 1, stagger: 0.02, duration: 0.6, ease: 'power2.out' }, 0)
  }
  if (fills.length) {
    tl.fromTo(fills, { scaleX: 0 }, { scaleX: 1, stagger: 0.08, duration: 0.7, ease: 'power2.out' }, 0)
  }
  lines.forEach((line) => {
    const length = line.getTotalLength()
    tl.fromTo(
      line,
      { strokeDasharray: length, strokeDashoffset: length },
      { strokeDashoffset: 0, duration: 0.9, ease: 'power1.inOut' },
      0,
    )
  })
  if (areas.length) {
    tl.fromTo(areas, { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.3)
  }
  if (instances.length) {
    tl.fromTo(instances, { opacity: 0.15 }, { opacity: 1, stagger: 0.05, duration: 0.3 }, 0.3)
  }
  return tl
}

export function FeatureShowcase() {
  const sectionRef = useRef<HTMLElement>(null)
  const progressRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return

    // gsap.context scopes every tween and ScrollTrigger; revert() on cleanup undoes them,
    // which also prevents doubled animations under React Strict Mode's double-invoked effects.
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const panels = gsap.utils.toArray<HTMLElement>('[data-panel]')
        const dots = gsap.utils.toArray<HTMLElement>('[data-dot]')
        const parts = (panel: HTMLElement) => panel.querySelectorAll('[data-part]')

        panels.forEach((panel, i) => gsap.set(parts(panel), i === 0 ? SHOWN : HIDDEN))

        // The intro animates the column wrappers, never the [data-part] elements, so it cannot
        // conflict with the pinned timeline when the user jumps directly past the showcase.
        const introCols = panels[0].querySelectorAll('[data-col]')
        const intro = gsap.timeline({
          scrollTrigger: { trigger: section, start: 'top 80%', end: 'top 10%', scrub: 1 },
        })
        intro.fromTo(introCols, HIDDEN, { ...SHOWN, stagger: 0.15, duration: 1, ease: 'power2.out' })
        intro.add(visualDetails(panels[0]), 0.3)

        let activeIndex = -1
        const setActive = (index: number) => {
          if (index === activeIndex) return
          activeIndex = index
          dots.forEach((dot, i) => {
            dot.toggleAttribute('data-active', i === index)
            if (i === index) dot.setAttribute('aria-current', 'step')
            else dot.removeAttribute('aria-current')
          })
        }
        setActive(0)

        const labelTimes: number[] = []
        const activeFromTime = (time: number) => {
          // A feature becomes active once its entrance is past the halfway point.
          let index = 0
          labelTimes.forEach((t, i) => {
            if (time >= t - 0.5) index = i
          })
          return index
        }

        const tl = gsap.timeline({
          defaults: { ease: 'power2.out' },
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${window.innerHeight * (panels.length - 1) * 1.25}`,
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            refreshPriority: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              if (progressRef.current) progressRef.current.style.transform = `scaleX(${self.progress})`
              setActive(activeFromTime(self.progress * (self.animation?.duration() ?? 0)))
            },
          },
        })

        tl.addLabel('feature-0', 0)
        tl.to({}, { duration: 0.5 })
        for (let i = 0; i < panels.length - 1; i++) {
          tl.to(parts(panels[i]), {
            autoAlpha: 0,
            y: -60,
            filter: 'blur(10px)',
            stagger: 0.06,
            duration: 0.8,
            ease: 'power2.in',
          })
          tl.fromTo(parts(panels[i + 1]), HIDDEN, { ...SHOWN, stagger: 0.1, duration: 1 }, '-=0.1')
          tl.add(visualDetails(panels[i + 1]), '<0.35')
          tl.addLabel(`feature-${i + 1}`)
          tl.to({}, { duration: 0.7 })
        }

        panels.forEach((_, i) => labelTimes.push(tl.labels[`feature-${i}`]))

        const scrollToFeature = (index: number) => {
          const st = tl.scrollTrigger
          if (!st) return
          const target = st.start + (st.end - st.start) * (labelTimes[index] / tl.duration())
          window.scrollTo({ top: Math.ceil(target), behavior: 'smooth' })
        }

        const cleanups = dots.map((dot, i) => {
          const onClick = () => scrollToFeature(i)
          dot.addEventListener('click', onClick)
          return () => dot.removeEventListener('click', onClick)
        })

        ScrollTrigger.refresh()

        return () => cleanups.forEach((fn) => fn())
      })
    }, section)

    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={sectionRef}
      aria-label="STRATOS features"
      className="relative motion-safe:h-svh motion-safe:overflow-hidden"
    >
      <nav
        aria-label="Feature showcase progress"
        className="absolute inset-x-0 bottom-3 z-10 mx-auto hidden w-full max-w-6xl items-center gap-4 px-5 motion-safe:flex sm:bottom-6 sm:gap-6 sm:px-6"
      >
        <ol className="flex items-center gap-1 sm:gap-2">
          {FEATURES.map((f, i) => (
            <li key={f.id}>
              <button
                type="button"
                data-dot
                aria-label={`Go to feature ${i + 1}: ${f.label}`}
                className="flex items-center gap-2 rounded-md px-2 py-2 text-xs text-muted-foreground transition-colors duration-500 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent data-[active]:text-foreground"
              >
                <span className="font-mono">{`0${i + 1}`}</span>
                <span className="hidden lg:inline">{f.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <div className="h-px flex-1 overflow-hidden bg-border">
          <span ref={progressRef} className="block h-full origin-left bg-gradient-to-r from-primary to-accent"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </nav>

      {FEATURES.map((feature, i) => {
        const Visual = feature.Visual
        return (
          <article
            key={feature.id}
            data-panel
            aria-labelledby={`feature-${feature.id}`}
            className="flex min-h-svh items-center px-5 pt-24 pb-10 sm:px-6 sm:pt-28 sm:pb-16 motion-safe:absolute motion-safe:inset-0 md:pb-20"
          >
            <Link href={feature.href} aria-label={`Open ${feature.label}`}
              className="mx-auto grid w-full max-w-6xl items-center gap-6 sm:gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
              <div data-col className="flex flex-col gap-3 sm:gap-4 md:gap-6">
                <p data-part className="motion-safe:invisible text-xs font-semibold uppercase tracking-[0.2em] text-accent">
                  {`0${i + 1} — ${feature.label}`}
                </p>
                <h2
                  id={`feature-${feature.id}`}
                  data-part
                  className="motion-safe:invisible font-heading text-3xl sm:text-4xl leading-[1.05] font-bold tracking-tight text-balance text-shadow-soft md:text-6xl lg:text-[4rem]"
                >
                  {feature.title}
                </h2>
                <p
                  data-part
                  className="motion-safe:invisible max-w-md text-[15px] sm:text-base leading-relaxed text-pretty text-foreground/75 text-shadow-soft md:text-lg"
                >
                  {feature.description}
                </p>
              </div>
              <div data-col>
                <div data-part className="motion-safe:invisible">
                  <Visual />
                </div>
              </div>
            </Link>
          </article>
        )
      })}
    </section>
  )
}
