import type { Series } from './history-data'
import {
  accuracyPercent,
  countLabel,
  examplesForms,
  formatInt,
  formatPercent,
  formatSeconds,
  formatTime,
  seriesForms,
  type DayGroup,
} from './history-stats'
import { OperationBadge } from './operation-badge'

type SeriesCardProps = {
  groups: DayGroup[]
  shown: number
  total: number
}

const headCell = 'h-10 px-2 text-right text-caption font-normal text-ink-muted'

// Серии, сгруппированные по дням. Это одна таблица, у каждого дня свой tbody.
export function SeriesCard({ groups, shown, total }: SeriesCardProps) {
  return (
    <section aria-labelledby="history-series-title" class="overflow-hidden rounded-lg border border-line bg-surface">
      <div class="flex items-center justify-between gap-4 px-6 py-[18px]">
        <h2 id="history-series-title" class="text-body font-medium text-ink">
          Серии
        </h2>
        <span class="font-mono text-caption text-ink-muted">
          {formatInt(shown)} из {formatInt(total)}
        </span>
      </div>

      {groups.length === 0 ? (
        <p class="border-t border-grid px-6 py-10 text-center text-label text-ink-muted">
          За этот период серий нет.
        </p>
      ) : (
        <table class="w-full border-collapse">
          <thead class="bg-subtle">
            <tr>
              <th scope="col" class="h-10 w-[72px] pl-6 text-left text-caption font-normal text-ink-muted">
                <span class="sr-only">Начало</span>
              </th>
              <th scope="col" class="w-10 p-0">
                <span class="sr-only">Операция</span>
              </th>
              <th scope="col" class="h-10 pl-4 text-left text-caption font-normal text-ink-muted">
                серия
              </th>
              <th scope="col" class={`${headCell} hidden sm:table-cell`}>
                примеры
              </th>
              <th scope="col" class={`${headCell} pr-6 sm:pr-2`}>
                результат
              </th>
              <th scope="col" class={`${headCell} hidden md:table-cell`}>
                точность
              </th>
              <th scope="col" class={`${headCell} hidden pr-6 md:table-cell`}>
                время
              </th>
            </tr>
          </thead>

          {groups.map((group) => (
            <tbody key={group.key} class="border-t border-grid first:border-t-0">
              <tr>
                <th scope="colgroup" colSpan={7} class="px-6 pt-4 pb-1 font-normal">
                  <span class="flex items-baseline justify-between gap-4">
                    <span class="text-caption font-medium text-ink">{group.label}</span>
                    <span class="font-mono text-caption text-ink-muted">
                      {countLabel(group.seriesCount, seriesForms)} · {countLabel(group.examplesCount, examplesForms)}
                    </span>
                  </span>
                </th>
              </tr>
              {group.rows.map((item) => (
                <SeriesRow key={item.id} item={item} />
              ))}
            </tbody>
          ))}
        </table>
      )}
    </section>
  )
}

function SeriesRow({ item }: { item: Series }) {
  const mistakes = item.examples - item.correct

  return (
    <tr class="h-[52px]">
      <td class="w-[72px] pl-6 font-mono text-caption text-ink-muted">{formatTime(item.startedAt)}</td>
      <td class="w-10 p-0">
        <OperationBadge operation={item.operation} />
      </td>
      <td class="pl-4 text-label text-ink">{item.name}</td>
      <td class="hidden px-2 text-right font-mono text-caption text-ink-muted sm:table-cell">{item.examples}</td>
      <td class="px-2 pr-6 text-right font-mono text-label whitespace-nowrap text-ink-muted sm:pr-2">
        <span class={mistakes > 0 ? 'text-danger' : 'text-ink'}>{item.correct}</span> / {item.examples}
      </td>
      <td class="hidden px-2 text-right font-mono text-caption whitespace-nowrap text-ink-muted md:table-cell">
        {formatPercent(accuracyPercent(item.correct, item.examples))}
      </td>
      <td class="hidden px-2 pr-6 text-right font-mono text-caption whitespace-nowrap text-ink-muted md:table-cell">
        {formatSeconds(item.averageTimeMs)}
      </td>
    </tr>
  )
}
