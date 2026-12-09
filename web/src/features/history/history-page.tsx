import { useMemo } from 'preact/hooks'
import { AppHeader } from '../../components/app-header'
import { Button, ButtonLink } from '../../components/ui/button'
import { usePageTitle } from '../../lib/use-page-title'
import { ActivityCard } from './activity-card'
import {
  activityByDay,
  countLabel,
  examplesForms,
  groupByDay,
  seriesForms,
  totalsOf,
} from './history-stats'
import { SeriesCard } from './series-card'
import { SummaryCard } from './summary-card'
import { useSeriesHistory } from './use-series-history'

export function HistoryPage() {
  usePageTitle('История — amaldar')

  const { status, series, nextBefore, loadingMore, moreError, loadMore, retry } =
    useSeriesHistory()
  const now = useMemo(() => new Date(), [])

  const totals = useMemo(() => totalsOf(series), [series])
  const groups = useMemo(() => groupByDay(series, series, now), [series, now])
  const activity = useMemo(() => activityByDay(series, now), [series, now])

  const subtitle =
    series.length > 0
      ? [countLabel(totals.series, seriesForms), countLabel(totals.examples, examplesForms)].join(
          ' · ',
        )
      : null

  return (
    <div class="flex min-h-dvh flex-col bg-page">
      <AppHeader />

      <main class="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-4 pt-12 pb-16 sm:px-6 lg:px-0">
        <div class="flex flex-col gap-2">
          <h1 class="text-display font-medium text-ink">История</h1>
          {subtitle ? <p class="text-label text-ink-muted">{subtitle}</p> : null}
        </div>

        {status === 'loading' ? <HistorySkeleton /> : null}
        {status === 'error' ? <HistoryError onRetry={retry} /> : null}

        {status === 'ready' && series.length === 0 ? <HistoryEmpty /> : null}

        {status === 'ready' && series.length > 0 ? (
          <>
            <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
              <SeriesCard groups={groups} shown={series.length} />

              <div class="flex flex-col gap-4">
                <SummaryCard totals={totals} />
                <ActivityCard days={activity} />
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-4 px-1">
              <p class="text-label text-ink-muted" aria-live="polite">
                {nextBefore === null
                  ? 'Все серии загружены'
                  : `Показаны последние ${countLabel(series.length, seriesForms)}`}
              </p>
              {nextBefore !== null ? (
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  class="h-10 rounded-md border border-line bg-surface px-4 text-label font-medium text-accent transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-45"
                >
                  {loadingMore ? 'Загружаем…' : 'Показать ещё'}
                </button>
              ) : null}
            </div>

            {moreError ? (
              <p role="alert" class="-mt-4 px-1 text-label text-danger">
                Не удалось загрузить ещё.{' '}
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  class="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  Повторить
                </button>
              </p>
            ) : null}
          </>
        ) : null}
      </main>
    </div>
  )
}

function HistorySkeleton() {
  return (
    <div aria-busy="true" class="flex flex-col gap-8">
      <span class="sr-only">Загружаем историю</span>
      <div class="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div class="h-[420px] animate-pulse rounded-lg border border-line bg-surface motion-reduce:animate-none" />
        <div class="flex flex-col gap-4">
          <div class="h-[180px] animate-pulse rounded-lg border border-line bg-surface motion-reduce:animate-none" />
          <div class="h-[220px] animate-pulse rounded-lg border border-line bg-surface motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  )
}

function HistoryError({ onRetry }: { onRetry: () => void }) {
  return (
    <section class="flex flex-col items-start gap-4 rounded-lg border border-line bg-surface p-6 sm:p-8">
      <div class="flex flex-col gap-2">
        <h2 class="text-title font-medium text-ink">Не удалось загрузить историю</h2>
        <p class="max-w-[560px] text-body text-ink-muted">
          Проверьте связь и попробуйте ещё раз.
        </p>
      </div>
      <Button variant="secondary" onClick={onRetry}>
        Повторить
      </Button>
    </section>
  )
}

function HistoryEmpty() {
  return (
    <section class="flex flex-col items-start gap-5 rounded-lg border border-line bg-surface p-6 sm:p-8">
      <div class="flex flex-col gap-2">
        <h2 class="text-title font-medium text-ink">Пока нет серий</h2>
        <p class="max-w-[560px] text-body text-ink-muted">
          Сыграйте первую серию, и она появится здесь.
        </p>
      </div>
      <ButtonLink href="/practice">Начать тренировку</ButtonLink>
    </section>
  )
}
