import Image from 'next/image'
import { cn } from '@/lib/utils'

export function StratosLogo({ className }: { className?: string }) {
  return (
    <a href="#top" className={cn('flex items-center rounded-md', className)} aria-label="STRATOS home">
      {/* Negative margins trim the transparent padding baked into the source PNG */}
      <Image
        src="/images/stratos-logo.png"
        alt="STRATOS"
        width={2172}
        height={724}
        priority
        className="-my-2.5 -ml-2 h-12 w-auto"
      />
    </a>
  )
}
