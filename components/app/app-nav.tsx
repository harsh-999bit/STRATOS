'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { NAV_ITEMS } from '@/lib/app/modules'
import { cn } from '@/lib/utils'

function isActive(pathname: string, href: string) {
  return href === '/app' ? pathname === '/app' : pathname.startsWith(href)
}

export function AppNav() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/75 backdrop-blur-xl">
      <nav aria-label="Application" className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 md:px-6">
        <Link href="/" className="flex shrink-0 items-center rounded-md" aria-label="STRATOS home">
          <Image src="/images/stratos-logo.png" alt="STRATOS" width={2172} height={724} className="-my-2 -ml-1.5 h-10 w-auto" />
        </Link>

        <ul className="hidden h-full items-center gap-1 xl:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href)
            return (
              <li key={item.href} className="relative flex h-full items-center">
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-surface/60 hover:text-foreground',
                    active ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {item.label}
                </Link>
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-gradient-to-r from-primary to-accent shadow-[0_0_12px_rgb(0_213_255/0.6)]"
                  />
                ) : null}
              </li>
            )
          })}
        </ul>

        <div className="ml-auto hidden items-center gap-3 xl:flex">
          <span className="flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            Workspace
          </span>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="app-mobile-menu"
          className="ml-auto flex size-10 items-center justify-center rounded-lg text-foreground hover:bg-surface/60 xl:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </nav>

      <div
        id="app-mobile-menu"
        inert={!open}
        className={cn('grid border-border transition-[grid-template-rows] duration-300 xl:hidden', open ? 'grid-rows-[1fr] border-t' : 'grid-rows-[0fr]')}
      >
        <div className="overflow-hidden">
          <ul className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href)
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center justify-between rounded-lg px-3 py-3 text-base transition-colors',
                      active ? 'bg-surface/60 text-foreground' : 'text-muted-foreground hover:bg-surface/40',
                    )}
                  >
                    {item.label}
                    {active ? <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" /> : null}
                  </Link>
                </li>
              )
            })}
            <li className="mt-2 flex items-center justify-between border-t border-border px-3 pt-4 pb-1">
              <span className="text-xs text-muted-foreground">Workspace</span>
            </li>
          </ul>
        </div>
      </div>
    </header>
  )
}
