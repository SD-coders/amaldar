import { ButtonLink } from '../../components/ui/button'
import { formatPair, formatPercent, formatSeconds } from '../stats/stats'
import type { PairStats } from '../stats/stats'

type WeakPairsCardProps = {
  pairs: PairStats[]
}

export function WeakPairsCard({ pairs }: WeakPairsCardProps) {
  const visible = pairs.slice(0, 3)

  return (
    <section class="flex flex-col gap-3 rounded-lg border border-line bg-surface px-6 pt-5 pb-6">
      <div class="flex items-center gap-4">
        <h2 class="text-body font-medium text-ink">Слабые пары</h2>
        <span class="flex-1" />
        <a
          href="/table"
          class="rounded-sm text-label text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Таблица 10×10
        </a>
      </div>

      {visible.length === 0 ? (
        <p class="py-3 text-label text-ink-muted">
          Пока нет слабых пар. Сыграйте ещё несколько серий.
        </p>
      ) : (
        <ul class="flex flex-col">
          {visible.map((pair) => (
            <li
              key={`${pair.operation}-${pair.a}-${pair.b}`}
              class="flex h-11 items-center gap-4"
            >
              <span class="font-mono text-body leading-[1.45] text-ink">{formatPair(pair)}</span>
              <span class="flex-1" />
              <span class="font-mono text-caption text-ink-muted">
                {formatSeconds(pair.average_time_ms)} · {formatPercent(pair.accuracy)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <ButtonLink variant="secondary" href="/practice">
        Отработать слабые пары
      </ButtonLink>
    </section>
  )
}
