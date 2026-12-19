import { cn } from '@/lib/utils'

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
}: {
  eyebrow: string
  title: React.ReactNode
  description?: string
  align?: 'left' | 'center'
}) {
  return (
    <div className={cn('flex flex-col gap-5', align === 'center' && 'items-center text-center')}>
      <p data-reveal className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
        {eyebrow}
      </p>
      <h2
        data-reveal
        className="font-heading max-w-3xl text-4xl leading-[1.08] font-bold tracking-tight text-balance text-shadow-soft md:text-5xl lg:text-6xl"
      >
        {title}
      </h2>
      {description ? (
        <p data-reveal className="max-w-2xl text-lg leading-relaxed text-pretty text-foreground/75">
          {description}
        </p>
      ) : null}
    </div>
  )
}
