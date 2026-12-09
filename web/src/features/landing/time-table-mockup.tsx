import { cn } from '../../lib/cn'

// Среднее время ответа в секундах: строка это первый множитель, столбец второй
const times = [
  ['1,4', '1,5', '1,2', '1,3', '1,4', '1,5', '1,2', '1,3', '1,4', '1,5'],
  ['1,5', '1,4', '2,2', '2,6', '2,2', '2,6', '2,2', '2,6', '3', '1,4'],
  ['1,2', '2,3', '1,6', '2,4', '2,9', '2,6', '3', '2,7', '3,1', '1,4'],
  ['1,3', '2,1', '2,6', '1,9', '2,8', '3,3', '3', '3,5', '3,2', '1,4'],
  ['1,4', '2,6', '2,4', '3', '2,3', '3,3', '3,8', '3,5', '4,1', '1,4'],
  ['1,5', '2,4', '3', '2,8', '3,4', '2,8', '3,8', '4,4', '5,4', '1,4'],
  ['1,2', '2,2', '2,8', '3,5', '3,3', '3,9', '3,4', '6,8', '5', '1,4'],
  ['1,3', '2,8', '2,7', '3,3', '4', '5,1', '6,1', '4,1', '5,1', '1,4'],
  ['1,4', '2,6', '3,3', '3,2', '3,9', '5,2', '4,6', '5,3', '4,8', '1,4'],
  ['1,5', '1,4', '1,4', '1,4', '1,4', '1,4', '1,4', '1,4', '1,4', '1,4'],
]

const numbers = Array.from({ length: 10 }, (_, index) => index + 1)

function cellClass(time: string) {
  const seconds = Number(time.replace(',', '.'))
  if (seconds >= 6) return 'border-2 border-accent bg-[#f3d2cc]'
  if (seconds >= 5) return 'bg-danger-bg'
  if (seconds >= 3) return 'bg-subtle'
  return 'border border-grid bg-surface'
}

const legend = [
  { label: 'быстрее 3 с', swatch: 'bg-surface' },
  { label: '3–5 с', swatch: 'bg-subtle' },
  { label: 'медленнее 5 с', swatch: 'bg-danger-bg' },
  { label: 'медленнее 6 с', swatch: 'bg-[#f3d2cc]' },
]

const headCell = 'flex h-6 items-center justify-center font-mono text-[10px] text-ink-muted sm:text-xs'

// Клетки дальше от левого верхнего угла вспыхивают позже, поэтому подсветка
// идёт по диагонали к правому нижнему углу.
const waveStepMs = 90

function waveDelay(row: number, col: number) {
  return { '--wave-delay': `${(row + col) * waveStepMs}ms` }
}

export function TimeTableMockup() {
  return (
    <div
      role="img"
      aria-label="Пример таблицы 10×10: среднее время ответа на каждую пару множителей, медленные пары выделены красным"
      class="flex w-full flex-col gap-4 rounded-lg border border-line bg-surface p-4 sm:p-6 xl:w-[576px] xl:shrink-0"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="font-medium text-ink">Таблица 10×10</span>
        <span class="font-mono text-caption text-ink-muted">среднее время пары</span>
      </div>

      <div class="grid grid-cols-[repeat(11,minmax(0,1fr))] gap-0.5 sm:gap-1">
        <span class={headCell}>×</span>
        {numbers.map((n) => (
          <span key={n} class={headCell}>
            {n}
          </span>
        ))}
        {times.map((row, rowIndex) => [
          <span key={`h${rowIndex}`} class={cn(headCell, 'h-8 sm:h-[38px]')}>
            {rowIndex + 1}
          </span>,
          ...row.map((time, colIndex) => (
            <span
              key={`${rowIndex}-${colIndex}`}
              class={cn(
                'table-wave flex h-8 items-center justify-center rounded-sm font-mono text-[10px] text-ink sm:h-[38px] sm:text-xs',
                cellClass(time),
              )}
              style={waveDelay(rowIndex, colIndex)}
            >
              {time}
            </span>
          )),
        ])}
      </div>

      <ul class="flex flex-wrap gap-x-4 gap-y-2 pt-1">
        {legend.map((item) => (
          <li key={item.label} class="flex items-center gap-2 font-mono text-xs text-ink-muted">
            <span class={cn('size-3 rounded-[3px] border border-grid', item.swatch)} />
            {item.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
