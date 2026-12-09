import { cn } from '../../lib/cn'
import {
  ACTIVITY_DAYS,
  countLabel,
  daysForms,
  formatShortDate,
  seriesForms,
  type ActivityDay,
} from './history-stats'

type ActivityCardProps = {
  days: ActivityDay[]
}

const BAR_AREA_PX = 56

export function ActivityCard({ days }: ActivityCardProps) {
  const active = days.filter((day) => day.count > 0).length
  const total = days.reduce((sum, day) => sum + day.count, 0)
  const max = Math.max(1, ...days.map((day) => day.count))
  const wide = days.length <= 14
  const first = days[0]
  const last = days[days.length - 1]

  const summary = `${countLabel(active, daysForms)} с тренировкой из ${days.length}, ${countLabel(total, seriesForms)}`

  return (
    <section class="rounded-lg border border-line bg-surface px-6 pt-5 pb-6">
      <div class="flex items-center justify-between gap-4">
        <h2 class="text-body font-medium text-ink">Активность</h2>
        <span class="text-caption text-ink-muted">{ACTIVITY_DAYS} дней</span>
      </div>

      <div
        role="img"
        aria-label={summary}
        class="mt-4 flex items-end justify-between"
        style={{ height: `${BAR_AREA_PX}px` }}
      >
        {days.map((day) => (
          <span
            key={day.key}
            class={cn(
              'rounded-[1px]',
              wide ? 'w-3' : 'w-1',
              day.count > 0 ? 'bg-accent' : 'bg-grid',
            )}
            style={{
              height: `${day.count > 0 ? Math.max(8, (day.count / max) * BAR_AREA_PX) : 2}px`,
            }}
          />
        ))}
      </div>

      {first && last ? (
        <div class="mt-3 flex justify-between text-caption text-ink-muted" aria-hidden="true">
          <span>{formatShortDate(first.date)}</span>
          <span>{formatShortDate(last.date)}</span>
        </div>
      ) : null}

      <div class="mt-5 flex items-center justify-between gap-4 text-caption text-ink-muted">
        <span class="font-mono">{countLabel(active, daysForms)} с тренировкой</span>
        <span class="font-mono">{countLabel(total, seriesForms)}</span>
      </div>
    </section>
  )
}
