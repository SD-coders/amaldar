import { ACCURACY_GOOD, ACCURACY_OK, ACCURACY_WEAK, borderClass, toneClass } from './table-utils'
import type { HeatLevel, TableMode } from './table-utils'
import { cn } from '../../lib/cn'

type LegendItem = { level: HeatLevel | null; label: string }

const legends: Record<TableMode, LegendItem[]> = {
  time: [
    { level: 0, label: 'быстрее 3 с' },
    { level: 1, label: '3–5 с' },
    { level: 2, label: 'медленнее 5 с' },
    { level: 3, label: 'медленнее 6 с' },
  ],
  errors: [
    { level: 0, label: `от ${ACCURACY_GOOD} % верно` },
    { level: 1, label: `${ACCURACY_OK}–${ACCURACY_GOOD - 1} %` },
    { level: 2, label: `${ACCURACY_WEAK}–${ACCURACY_OK - 1} %` },
    { level: 3, label: `ниже ${ACCURACY_WEAK} %` },
  ],
}

const noData: LegendItem = { level: null, label: 'нет данных' }

// Легенда меняется вместе с режимом таблицы.
export function HeatLegend({ mode }: { mode: TableMode }) {
  return (
    <ul aria-label="Легенда" class="flex flex-wrap gap-x-5 gap-y-2">
      {[...legends[mode], noData].map((item) => (
        <li key={item.label} class="flex items-center gap-2">
          <span aria-hidden="true" class={cn('size-3.5 rounded-[3px]', toneClass(item.level), borderClass(item.level))} />
          <span class="text-caption text-ink-muted">{item.label}</span>
        </li>
      ))}
    </ul>
  )
}
