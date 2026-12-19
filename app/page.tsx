import { EarthBackground } from '@/components/stratos/earth-background'
import { SiteNav } from '@/components/stratos/site-nav'
import { Hero } from '@/components/stratos/hero'
import { FeatureShowcase } from '@/components/stratos/feature-showcase'
import { PlatformSection } from '@/components/stratos/platform-section'
import { CapabilitiesSection } from '@/components/stratos/capabilities-section'
import { HowItWorksSection } from '@/components/stratos/how-it-works-section'
import { EconomicsSection } from '@/components/stratos/economics-section'
import { SiteFooter } from '@/components/stratos/site-footer'
import { ScrollChoreography } from '@/components/stratos/scroll-choreography'

export default function Page() {
  return (
    <ScrollChoreography>
      <EarthBackground />
      <SiteNav />
      <main>
        <Hero />
        <FeatureShowcase />
        <PlatformSection />
        <CapabilitiesSection />
        <HowItWorksSection />
        <EconomicsSection />
      </main>
      <SiteFooter />
    </ScrollChoreography>
  )
}
