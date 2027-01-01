import { Button } from '../../components/ui/button'
import { StatCard } from '../home/stat-card'
import type { Stat } from '../home/stat-card'
import { formatInt, formatPercent, formatSeconds } from '../stats/stats'
import type { StatsTotals } from '../stats/stats'
import { useStats } from '../stats/use-stats'

export function ProfileStats() {
  const { state, retry } = useStats()

  if (state.status === 'error') return <ProfileStatsError onRetry={retry} />

  const loading = state.status === 'loading'

  return (
    <section
      aria-label="Показатели"
      aria-busy={loading}
      class="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 lg:grid-cols-4"
    >
      {loading ? (
        <>
          <span class="sr-only">Загружаем статистику</span>
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              class="h-[119px] animate-pulse rounded-lg border border-line bg-surface motion-reduce:animate-none"
            />
          ))}
        </>
      ) : (
        buildCards(state.data.totals).map((stat) => <StatCard key={stat.label} {...stat} />)
      )}
    </section>
  )
}

function buildCards(totals: StatsTotals): Stat[] {
  // Без ответов API отдаёт нули. «0 %» читалось бы как плохой результат,
  // поэтому показываем прочерк.
  const empty = totals.attempts === 0

  return [
    {
      label: 'Всего ответов',
      value: empty ? '—' : formatInt(totals.attempts),
      hint: empty ? 'Появится после первой серии' : 'за всё время',
    },
    {
      label: 'Рекорд серии',
      value: empty ? '—' : formatInt(totals.record),
      hint: 'верных в одной серии',
    },
    {
      label: 'Среднее время',
      value: empty ? '—' : formatSeconds(totals.average_time_ms),
      hint: 'по всем операциям',
    },
    {
      label: 'Точность',
      value: empty ? '—' : formatPercent(totals.accuracy),
      hint: empty ? 'за всё время' : `${formatInt(totals.correct)} из ${formatInt(totals.attempts)} верно`,
    },
  ]
}

function ProfileStatsError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      aria-label="Показатели"
      class="flex flex-col items-start gap-4 rounded-lg border border-line bg-surface p-6 sm:p-8"
    >
      <p role="alert" class="text-body text-ink">
        Не удалось загрузить статистику.
      </p>
      <Button variant="secondary" onClick={onRetry}>
        Повторить
      </Button>
    </section>
  )
}
