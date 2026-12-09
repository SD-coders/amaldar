import { useMemo, useState } from 'preact/hooks'
import { AppHeader } from '../../components/app-header'
import { SegmentedControl } from '../../components/ui/segmented-control'
import { usePageTitle } from '../../lib/use-page-title'
import { HeatGrid } from './heat-grid'
import type { CellPosition } from './heat-grid'
import { HeatLegend } from './heat-legend'
import { PairPanel } from './pair-panel'
import { demoPairStats } from './table-data'
import { averageNorm, countSlow, getStat, indexStats, slowestPair } from './table-utils'
import type { TableMode } from './table-utils'

const modeOptions: { value: TableMode; label: string }[] = [
  { value: 'time', label: 'Время' },
  { value: 'errors', label: 'Ошибки' },
]

export function TablePage() {
  usePageTitle('Таблица 10×10 — amaldar')

  // Позже сюда придёт ответ GET /api/stats (SD-23).
  const pairStats = demoPairStats
  const index = useMemo(() => indexStats(pairStats), [pairStats])
  const normMs = useMemo(() => averageNorm(pairStats), [pairStats])
  const slowCount = useMemo(() => countSlow(pairStats), [pairStats])

  const [mode, setMode] = useState<TableMode>('time')
  const [selected, setSelected] = useState<CellPosition>(() => {
    const slowest = slowestPair(pairStats)
    return slowest ? { a: slowest.a, b: slowest.b } : { a: 1, b: 1 }
  })

  return (
    <div class="flex min-h-dvh flex-col bg-page">
      <AppHeader />

      <main class="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-4 pt-12 pb-16 sm:px-6 lg:px-0">
        <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-6">
          <div class="flex min-w-0 flex-1 flex-col gap-2">
            <h1 class="text-display font-medium text-ink">Таблица умножения 10×10</h1>
            <p class="text-body text-ink-muted">Нажмите на клетку, чтобы увидеть время и ошибки по паре</p>
          </div>
          <SegmentedControl
            label="Что показывать в таблице"
            options={modeOptions}
            value={mode}
            onChange={setMode}
            class="self-start sm:self-auto"
          />
        </div>

        <HeatLegend mode={mode} />

        <div class="flex flex-col gap-6 lg:flex-row lg:items-start">
          <section
            aria-label="Таблица умножения"
            class="relative min-w-0 overflow-x-auto rounded-lg border border-line bg-surface p-6 lg:shrink-0"
          >
            <HeatGrid stats={index} mode={mode} selected={selected} onSelect={setSelected} />
          </section>

          <PairPanel
            cell={selected}
            stat={getStat(index, selected.a, selected.b)}
            normMs={normMs}
            slowCount={slowCount}
          />
        </div>
      </main>
    </div>
  )
}
