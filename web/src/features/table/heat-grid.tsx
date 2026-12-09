import type { TargetedKeyboardEvent } from 'preact'
import { useRef, useState } from 'preact/hooks'
import { cn } from '../../lib/cn'
import { TABLE_SIZE } from './table-data'
import {
  accuracyPercent,
  borderClass,
  describePair,
  formatSeconds,
  getStat,
  levelOf,
  toneClass,
} from './table-utils'
import type { StatsIndex, TableMode } from './table-utils'

export type CellPosition = { a: number; b: number }

type HeatGridProps = {
  stats: StatsIndex
  mode: TableMode
  selected: CellPosition
  onSelect: (cell: CellPosition) => void
}

const numbers = Array.from({ length: TABLE_SIZE }, (_, index) => index + 1)

const cellBox = 'flex size-[52px] shrink-0 items-center justify-center rounded-sm'
const headerBox = 'flex h-8 w-[52px] shrink-0 items-center justify-center font-mono text-label text-ink'

function clamp(value: number): number {
  return Math.min(TABLE_SIZE, Math.max(1, value))
}

// Сетка по шаблону ARIA grid: одна клетка в табе, остальные стрелками.
export function HeatGrid({ stats, mode, selected, onSelect }: HeatGridProps) {
  const gridRef = useRef<HTMLDivElement>(null)
  const [focus, setFocus] = useState<CellPosition>(selected)

  function moveTo(cell: CellPosition) {
    setFocus(cell)
    gridRef.current?.querySelector<HTMLElement>(`[data-cell="${cell.a}-${cell.b}"]`)?.focus()
  }

  function onKeyDown(event: TargetedKeyboardEvent<HTMLDivElement>, cell: CellPosition) {
    const { a, b } = cell
    let next: CellPosition | null = null

    switch (event.key) {
      case 'ArrowRight':
        next = { a, b: clamp(b + 1) }
        break
      case 'ArrowLeft':
        next = { a, b: clamp(b - 1) }
        break
      case 'ArrowDown':
        next = { a: clamp(a + 1), b }
        break
      case 'ArrowUp':
        next = { a: clamp(a - 1), b }
        break
      case 'Home':
        next = event.ctrlKey ? { a: 1, b: 1 } : { a, b: 1 }
        break
      case 'End':
        next = event.ctrlKey ? { a: TABLE_SIZE, b: TABLE_SIZE } : { a, b: TABLE_SIZE }
        break
      case 'Enter':
      case ' ':
        event.preventDefault()
        onSelect(cell)
        return
      default:
        return
    }

    event.preventDefault()
    moveTo(next)
  }

  return (
    <div
      ref={gridRef}
      role="grid"
      aria-label="Время и точность по парам таблицы умножения"
      class="flex w-max flex-col gap-1"
    >
      <div role="row" class="flex gap-1">
        <div role="columnheader" class={cn(headerBox, 'font-mono text-caption text-ink-muted')}>
          <span aria-hidden="true">×</span>
          <span class="sr-only">Первый множитель в строке, второй в столбце</span>
        </div>
        {numbers.map((b) => (
          <div key={b} role="columnheader" class={headerBox}>
            {b}
          </div>
        ))}
      </div>

      {numbers.map((a) => (
        <div key={a} role="row" class="flex gap-1">
          <div role="rowheader" class={cn(cellBox, 'font-mono text-caption text-ink-muted')}>
            {a}
          </div>
          {numbers.map((b) => {
            const stat = getStat(stats, a, b)
            const level = levelOf(stat, mode)
            const isSelected = selected.a === a && selected.b === b
            const isFocus = focus.a === a && focus.b === b
            const text = !stat ? '–' : mode === 'time' ? formatSeconds(stat.avgMs) : `${accuracyPercent(stat)}%`

            return (
              <div
                key={b}
                role="gridcell"
                data-cell={`${a}-${b}`}
                tabIndex={isFocus ? 0 : -1}
                aria-selected={isSelected}
                onClick={() => {
                  setFocus({ a, b })
                  onSelect({ a, b })
                }}
                onKeyDown={(event) => onKeyDown(event, { a, b })}
                class={cn(
                  cellBox,
                  'cursor-pointer font-mono text-label transition-colors hover:brightness-95',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                  toneClass(level),
                  borderClass(level, isSelected),
                  isSelected && 'font-medium',
                )}
              >
                <span aria-hidden="true">{text}</span>
                <span class="sr-only">{describePair(a, b, stat)}</span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
