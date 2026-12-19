import Image from 'next/image'

export function EarthBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <Image
        src="/images/earth-horizon.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[50%_42%]"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-transparent to-background/30" />
      <div
        data-scrim
        className="absolute inset-0 bg-background opacity-0"
      />
    </div>
  )
}
