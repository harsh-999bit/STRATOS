import type { Metadata } from 'next'
import { AppBackground } from '@/components/app/app-background'
import { AppNav } from '@/components/app/app-nav'

export const metadata: Metadata = {
  title: {
    template: '%s · STRATOS',
    default: 'Overview · STRATOS',
  },
  description: 'STRATOS infrastructure intelligence workspace.',
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <AppBackground />
      <AppNav />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 md:px-6 md:py-12">{children}</main>
    </div>
  )
}
