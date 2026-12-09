import { AppHeader } from '../../components/app-header'
import { Button, ButtonLink } from '../../components/ui/button'
import { usePageTitle } from '../../lib/use-page-title'
import { formatInt, formatPair, formatPercent, formatSeconds } from '../stats/stats'
import type { Stats } from '../stats/stats'
import { useStats } from '../stats/use-stats'
import { NewSeriesCard } from './new-series-card'
import { OperationsBreakdown } from './operations-breakdown'
import { StatCard } from './stat-card'
import type { Stat } from './stat-card'
import { WeakPairsCard } from './weak-pairs-card'

export function HomePage() {
  usePageTitle('Главная — amaldar')

  const { state, retry } = useStats()

  return (
    <div class="flex min-h-dvh flex-col bg-page">
      <AppHeader />

      <main class="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-4 pt-12 pb-16 sm:px-6 lg:px-0">
        <NewSeriesCard />

        {state.status === 'loading' ? <HomeStatsSkeleton /> : null}
        {state.status === 'error' ? <HomeStatsError onRetry={retry} /> : null}
        {state.status === 'ready' ? (
          state.data.totals.attempts === 0 ? (
            <HomeEmptyStats />
          ) : (
            <HomeStats data={state.data} />
          )
        ) : null}
      </main>
    </div>
  )
}

function buildCards(data: Stats): Stat[] {
  const totals = data.totals
  const weak = data.weak_pairs[0]

  const cards: Stat[] = [
    {
      label: 'Среднее время',
      value: formatSeconds(totals.average_time_ms),
      hint: 'за всё время',
    },
    {
      label: 'Точность',
      value: formatPercent(totals.accuracy),
      hint: `${formatInt(totals.correct)} из ${formatInt(totals.attempts)} верно`,
    },
    {
      label: 'Рекорд серии',
      value: formatInt(totals.record),
      hint: 'верных в одной серии',
    },
  ]

  cards.push(
    weak
      ? {
          label: 'Слабая пара',
          value: formatPair(weak),
          hint: `${formatSeconds(weak.average_time_ms)} · ${formatPercent(weak.accuracy)} верно`,
          tone: 'danger',
        }
      : {
          label: 'Слабая пара',
          value: 'Пока нет',
          hint: 'Появится после нескольких серий',
        },
  )

  return cards
}

function HomeStats({ data }: { data: Stats }) {
  const cards = buildCards(data)

  return (
    <>
      <section aria-label="Показатели" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </section>

      <section aria-label="Аналитика" class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <OperationsBreakdown operations={data.operations} />
        <WeakPairsCard pairs={data.weak_pairs} />
      </section>
    </>
  )
}

function HomeStatsSkeleton() {
  return (
    <div aria-busy="true" class="flex flex-col gap-6">
      <span class="sr-only">Загружаем статистику</span>

      <section aria-label="Показатели" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            class="h-[104px] animate-pulse rounded-lg border border-line bg-surface motion-reduce:animate-none"
          />
        ))}
      </section>

      <section aria-label="Аналитика" class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div class="h-[280px] animate-pulse rounded-lg border border-line bg-surface motion-reduce:animate-none" />
        <div class="h-[280px] animate-pulse rounded-lg border border-line bg-surface motion-reduce:animate-none" />
      </section>
    </div>
  )
}

function HomeStatsError({ onRetry }: { onRetry: () => void }) {
  return (
    <section class="flex flex-col items-start gap-4 rounded-lg border border-line bg-surface p-6 sm:p-8">
      <div class="flex flex-col gap-2">
        <h2 class="text-title font-medium text-ink">Не удалось загрузить статистику</h2>
        <p class="max-w-[560px] text-body text-ink-muted">
          Тренировка работает и без неё. Попробуйте обновить данные ещё раз.
        </p>
      </div>
      <Button variant="secondary" onClick={onRetry}>
        Повторить
      </Button>
    </section>
  )
}

function HomeEmptyStats() {
  return (
    <section class="flex flex-col items-start gap-5 rounded-lg border border-line bg-surface p-6 sm:p-8">
      <div class="flex flex-col gap-2">
        <h2 class="text-title font-medium text-ink">Первая серия впереди</h2>
        <p class="max-w-[560px] text-body text-ink-muted">
          Сыграйте серию, и здесь появятся среднее время, точность и слабые пары.
        </p>
      </div>
      <ButtonLink href="/practice">Начать тренировку</ButtonLink>
    </section>
  )
}
