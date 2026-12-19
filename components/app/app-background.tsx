import Image from 'next/image'

export function AppBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <Image
        src="/images/earth-horizon.png"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[50%_42%] opacity-40"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/85 to-background" />
    </div>
  )
}
