import { usePageTitle } from '../../lib/use-page-title'
import { FactsStrip } from './facts-strip'
import { FinalCta } from './final-cta'
import { Hero } from './hero'
import { HowItWorks } from './how-it-works'
import { LandingFooter } from './landing-footer'
import { LandingHeader } from './landing-header'
import { Mistakes } from './mistakes'
import { Numbers } from './numbers'
import { Pricing } from './pricing'
import { WaveLab } from './wave-lab'

export function LandingPage() {
  usePageTitle('amaldar — тренажёр устного счёта')

  return (
    <div class="flex min-h-dvh flex-col overflow-x-clip bg-page">
      <LandingHeader />
      <main>
        <Hero />
        <FactsStrip />
        <HowItWorks />
        <WaveLab />
        <Mistakes />
        <Numbers />
        <Pricing />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  )
}
