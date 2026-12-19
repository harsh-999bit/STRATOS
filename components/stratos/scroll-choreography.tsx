'use client'

import { useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

/**
 * Animates foreground content only. The Earth background is never targeted;
 * the only background-layer change is the opacity of a flat scrim for legibility.
 */
export function ScrollChoreography({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-hero-item]', {
          opacity: 0,
          y: 28,
          filter: 'blur(8px)',
          duration: 1.1,
          ease: 'power3.out',
          stagger: 0.12,
          delay: 0.15,
        })

        gsap.to('[data-hero-content]', {
          opacity: 0,
          y: -80,
          ease: 'none',
          scrollTrigger: {
            trigger: '[data-hero]',
            start: 'top top',
            end: 'bottom 25%',
            scrub: true,
          },
        })

        gsap.utils.toArray<HTMLElement>('[data-section]').forEach((section) => {
          const items = section.querySelectorAll('[data-reveal]')
          gsap.from(items, {
            opacity: 0,
            y: 40,
            duration: 1,
            ease: 'power3.out',
            stagger: 0.08,
            scrollTrigger: {
              trigger: section,
              start: 'top 75%',
              toggleActions: 'play none none reverse',
            },
          })
        })
      })

      gsap.to('[data-scrim]', {
        opacity: 0.55,
        ease: 'none',
        scrollTrigger: {
          trigger: '[data-hero]',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      })

      return () => mm.revert()
    },
    { scope: root },
  )

  return <div ref={root}>{children}</div>
}
