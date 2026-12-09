import { AppHeader } from '../../components/app-header'
import { usePageTitle } from '../../lib/use-page-title'
import { NewSeriesCard } from './new-series-card'
import { OperationsBreakdown } from './operations-breakdown'
import { StatCard } from './stat-card'
import { stats } from './home-data'
import { WeakPairsCard } from './weak-pairs-card'

export function HomePage() {
  usePageTitle('Главная — amaldar')

  return (
    <div class="flex min-h-dvh flex-col bg-page">
      <AppHeader />

      <main class="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-4 pt-12 pb-16 sm:px-6 lg:px-0">
        <NewSeriesCard />

        <section aria-label="Показатели" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </section>

        <section aria-label="Аналитика" class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <OperationsBreakdown />
          <WeakPairsCard />
        </section>
      </main>
    </div>
  )
}
