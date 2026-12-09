import { useMemo, useState } from 'preact/hooks'
import { AppHeader } from '../../components/app-header'
import { SegmentedControl } from '../../components/ui/segmented-control'
import { usePageTitle } from '../../lib/use-page-title'
import { ActivityCard } from './activity-card'
import { demoHistory } from './history-data'
import {
  activityByDay,
  countLabel,
  examplesForms,
  filterByPeriod,
  filterMistakes,
  groupByDay,
  seriesForms,
  subtitleDate,
  topMistakes,
  totalsOf,
  type Period,
} from './history-stats'
import { MistakesCard } from './mistakes-card'
import { SeriesCard } from './series-card'
import { SummaryCard } from './summary-card'

const PAGE_SIZE = 8

const periodOptions: { value: Period; label: string }[] = [
  { value: 7, label: '7 дней' },
  { value: 30, label: '30 дней' },
  { value: 'all', label: 'Всё' },
]

export function HistoryPage() {
  usePageTitle('История — amaldar')

  // Сейчас данные демонстрационные. Когда появится GET /api/series (SD-22),
  // достаточно подменить источник здесь.
  const { series, mistakes } = demoHistory
  const now = useMemo(() => new Date(), [])

  const [period, setPeriod] = useState<Period>(30)
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  const inPeriod = useMemo(() => filterByPeriod(series, period, now), [series, period, now])
  const totals = useMemo(() => totalsOf(inPeriod), [inPeriod])
  const visible = inPeriod.slice(0, visibleCount)
  const groups = useMemo(() => groupByDay(visible, inPeriod, now), [visible, inPeriod, now])
  const activity = useMemo(() => activityByDay(inPeriod, period, now), [inPeriod, period, now])
  const frequent = useMemo(() => topMistakes(filterMistakes(mistakes, period, now), 4), [mistakes, period, now])

  const since = subtitleDate(period, inPeriod, now)
  const subtitle = [
    countLabel(totals.series, seriesForms),
    countLabel(totals.examples, examplesForms),
    since ? `с ${since}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  function changePeriod(next: Period) {
    setPeriod(next)
    setVisibleCount(PAGE_SIZE)
  }

  const hasMore = visible.length < inPeriod.length

  return (
    <div class="flex min-h-dvh flex-col bg-page">
      <AppHeader />

      <main class="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-4 pt-12 pb-16 sm:px-6 lg:px-0">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-col gap-2">
            <h1 class="text-display font-medium text-ink">История</h1>
            <p class="text-label text-ink-muted">{subtitle}</p>
          </div>
          <SegmentedControl label="Период" options={periodOptions} value={period} onChange={changePeriod} />
        </div>

        <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <SeriesCard groups={groups} shown={visible.length} total={inPeriod.length} />

          <div class="flex flex-col gap-4">
            <SummaryCard period={period} totals={totals} />
            <ActivityCard period={period} days={activity} />
            <MistakesCard top={frequent.top} distinct={frequent.distinct} />
          </div>
        </div>

        {inPeriod.length > 0 ? (
          <div class="flex flex-wrap items-center justify-between gap-4 px-1">
            <p class="text-label text-ink-muted" aria-live="polite">
              {hasMore
                ? `Показаны последние ${visible.length} серий из ${inPeriod.length}`
                : `Показаны все ${countLabel(inPeriod.length, seriesForms)}`}
            </p>
            {hasMore ? (
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                class="h-10 rounded-md border border-line bg-surface px-4 text-label font-medium text-accent transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Показать ещё
              </button>
            ) : null}
          </div>
        ) : null}
      </main>
    </div>
  )
}
