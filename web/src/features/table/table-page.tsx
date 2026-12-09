import { useMemo, useState } from 'preact/hooks'
import { AppHeader } from '../../components/app-header'
import { Button, ButtonLink } from '../../components/ui/button'
import { SegmentedControl } from '../../components/ui/segmented-control'
import { usePageTitle } from '../../lib/use-page-title'
import { useStats } from '../stats/use-stats'
import { HeatGrid } from './heat-grid'
import type { CellPosition } from './heat-grid'
import { HeatLegend } from './heat-legend'
import { PairPanel } from './pair-panel'
import { pairStatsFromApi } from './table-data'
import { averageNorm, countSlow, getStat, indexStats, slowestPair } from './table-utils'
import type { TableMode } from './table-utils'

const modeOptions: { value: TableMode; label: string }[] = [
  { value: 'time', label: 'Время' },
  { value: 'errors', label: 'Ошибки' },
]

export function TablePage() {
  usePageTitle('Таблица 10×10 — amaldar')

  const { state, retry } = useStats()
  const data = state.status === 'ready' ? state.data : null
  const pairStats = useMemo(
    () => (data ? pairStatsFromApi(data.multiplication) : []),
    [data],
  )
  const index = useMemo(() => indexStats(pairStats), [pairStats])
  const normMs = useMemo(() => averageNorm(pairStats), [pairStats])
  const slowCount = useMemo(() => countSlow(pairStats), [pairStats])
  const slowest = useMemo(() => slowestPair(pairStats), [pairStats])

  const [mode, setMode] = useState<TableMode>('time')
  const [selected, setSelected] = useState<CellPosition | null>(null)
  const active = selected ?? (slowest ? { a: slowest.a, b: slowest.b } : { a: 1, b: 1 })

  return (
    <div class="flex min-h-dvh flex-col bg-page">
      <AppHeader />

      <main class="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-4 pt-12 pb-16 sm:px-6 lg:px-0">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <h1 class="text-display font-medium text-ink">Таблица умножения 10×10</h1>
            <p class="text-body text-ink-muted">
              Нажмите на клетку, чтобы увидеть время и ошибки по паре
            </p>
          </div>
          <SegmentedControl
            label="Что показывать в таблице"
            options={modeOptions}
            value={mode}
            onChange={setMode}
            class="self-start sm:self-auto"
          />
        </div>

        {state.status === 'loading' ? <TableSkeleton /> : null}
        {state.status === 'error' ? <TableError onRetry={retry} /> : null}
        {state.status === 'ready' ? (
          <>
            <HeatLegend mode={mode} />

            {pairStats.length === 0 ? (
              <section class="flex flex-col gap-3 rounded-lg border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex flex-col gap-1">
                  <h2 class="text-body font-medium text-ink">Пока нет данных по умножению</h2>
                  <p class="text-label text-ink-muted">
                    Сыграйте серию с умножением, и клетки заполнятся.
                  </p>
                </div>
                <ButtonLink href="/practice?ops=multiply" variant="secondary">
                  Начать тренировку
                </ButtonLink>
              </section>
            ) : null}

            <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
              <section
                aria-label="Таблица умножения"
                class="relative min-w-0 overflow-x-auto rounded-lg border border-line bg-surface p-6 lg:shrink-0"
              >
                <HeatGrid
                  stats={index}
                  mode={mode}
                  selected={active}
                  onSelect={setSelected}
                />
              </section>

              <PairPanel
                cell={active}
                stat={getStat(index, active.a, active.b)}
                normMs={normMs}
                slowCount={slowCount}
              />
            </div>
          </>
        ) : null}
      </main>
    </div>
  )
}

function TableSkeleton() {
  return (
    <div aria-busy="true" class="flex flex-col gap-6">
      <span class="sr-only">Загружаем таблицу</span>
      <div class="h-[560px] animate-pulse rounded-lg border border-line bg-surface motion-reduce:animate-none" />
    </div>
  )
}

function TableError({ onRetry }: { onRetry: () => void }) {
  return (
    <section class="flex flex-col items-start gap-4 rounded-lg border border-line bg-surface p-6 sm:p-8">
      <div class="flex flex-col gap-2">
        <h2 class="text-title font-medium text-ink">Не удалось загрузить таблицу</h2>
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
