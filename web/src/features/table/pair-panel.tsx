import { ButtonLink } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import type { PairStat } from './table-data'
import { accuracyPercent, formatSeconds, pairStatus, statusLabels } from './table-utils'
import type { CellPosition } from './heat-grid'

type PairPanelProps = {
  cell: CellPosition
  stat: PairStat | undefined
  // Норма: среднее время по всем парам с попытками, мс.
  normMs: number | null
  slowCount: number
}

export function PairPanel({ cell, stat, normMs, slowCount }: PairPanelProps) {
  const { a, b } = cell
  const status = pairStatus(stat)
  const slow = status === 'slow'
  const normText = normMs === null ? null : `${formatSeconds(normMs)} с`

  return (
    <section aria-labelledby="pair-panel-title" class="flex min-w-0 flex-col gap-5 rounded-lg border border-line bg-surface p-6 lg:flex-1">
      <div class="flex items-center justify-between gap-4">
        <h2 id="pair-panel-title" class="text-caption font-normal text-ink-muted">
          Выбранная пара
        </h2>
        <span class={cn('text-caption', slow ? 'text-danger' : 'text-ink-muted')}>{statusLabels[status]}</span>
      </div>

      {/* Скринридер слышит смену выбранной пары */}
      <p role="status" class="sr-only">
        Выбрана пара {a} × {b}, {statusLabels[status]}
      </p>

      <p class="font-mono text-[2.25rem] leading-[1.2] font-medium whitespace-nowrap text-ink sm:text-[3rem]">
        {a} × {b} = {a * b}
      </p>

      <p class="text-label text-ink-muted">
        {stat && normText
          ? `В среднем ${formatSeconds(stat.avgMs)} с при вашей норме ${normText}.${
              stat.topWrong !== undefined ? ` Чаще всего вы отвечаете ${stat.topWrong}.` : ''
            }`
          : 'Эту пару вы ещё не решали.'}
      </p>

      <div class="flex gap-3">
        <div class="flex flex-1 flex-col gap-1 rounded-md bg-subtle px-4 py-3">
          <span class="text-caption text-ink-muted">Время</span>
          <span class={cn('font-mono text-math-md font-medium', slow ? 'text-danger' : 'text-ink')}>
            {stat ? `${formatSeconds(stat.avgMs)} с` : '–'}
          </span>
          <span class="text-caption text-ink-muted">{normText ? `норма ${normText}` : 'нет нормы'}</span>
        </div>
        <div class="flex flex-1 flex-col gap-1 rounded-md bg-subtle px-4 py-3">
          <span class="text-caption text-ink-muted">Точность</span>
          <span class="font-mono text-math-md font-medium text-ink">{stat ? `${accuracyPercent(stat)} %` : '–'}</span>
          <span class="text-caption text-ink-muted">{stat ? `${stat.correct} из ${stat.attempts}` : 'нет попыток'}</span>
        </div>
      </div>

      <ButtonLink variant="secondary" href="/practice?ops=multiply">
        {slowCount > 0 ? `Отработать слабые пары · ${slowCount}` : 'Тренировать умножение'}
      </ButtonLink>
    </section>
  )
}
