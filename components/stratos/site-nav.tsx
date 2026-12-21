'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { StratosLogo } from './stratos-logo'
import { NAV_LINKS } from './nav-links'
import { cn } from '@/lib/utils'

export function SiteNav() {
  const [open, setOpen] = useState(false)

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-4 pt-4 md:px-8 md:pt-6">
      <nav
        aria-label="Primary"
        className="glass mx-auto flex max-w-6xl flex-col rounded-2xl px-4 py-3 md:px-6"
      >
        <div className="flex items-center justify-between gap-6">
          <StratosLogo />

          <ul className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="text-sm text-foreground/80 transition-colors hover:text-foreground"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-6 md:flex">
            <Link href="/app" className="text-sm text-foreground/80 transition-colors hover:text-foreground">
              Workspace
            </Link>
            <GetStartedButton />
          </div>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            className="flex size-10 items-center justify-center rounded-lg text-foreground md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
          </button>
        </div>

        <div
          id="mobile-menu"
          inert={!open}
          className={cn('grid transition-[grid-template-rows] duration-300 md:hidden', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}
        >
          <div className="overflow-hidden">
            <ul className="flex flex-col gap-1 pt-4">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-lg px-2 py-3 text-base text-foreground/85 hover:bg-surface/50"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-4 border-t border-border py-4 mt-2">
              <Link href="/app" onClick={() => setOpen(false)} className="px-2 text-base text-foreground/85">
                Workspace
              </Link>
              <GetStartedButton />
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}

function GetStartedButton() {
  return (
    <Link
      href="/app"
      className="rounded-lg bg-gradient-to-b from-[#1aa0ff] to-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-[0_0_24px_-4px_rgb(0_140_255/0.7),inset_0_1px_0_rgb(234_244_255/0.35)] ring-1 ring-accent/40 transition hover:shadow-[0_0_32px_-2px_rgb(0_213_255/0.7),inset_0_1px_0_rgb(234_244_255/0.35)]"
    >
      Get Started
    </Link>
  )
}
