import { formatInt, formatPercent, periodTitle, type Period, type Totals } from './history-stats'

type SummaryCardProps = {
  period: Period
  totals: Totals
}

export function SummaryCard({ period, totals }: SummaryCardProps) {
  const items = [
    { label: 'Серий', value: formatInt(totals.series) },
    { label: 'Примеров', value: formatInt(totals.examples) },
    { label: 'Точность', value: formatPercent(totals.accuracy) },
    { label: 'Ошибок', value: formatInt(totals.mistakes) },
  ]

  return (
    <section class="rounded-lg border border-line bg-surface px-6 pt-5 pb-6">
      <h2 class="text-body font-medium text-ink">Итоги за {periodTitle(period)}</h2>
      <dl class="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
        {items.map((item) => (
          <div key={item.label}>
            <dt class="text-caption text-ink-muted">{item.label}</dt>
            <dd class="font-mono text-math-md font-medium text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
