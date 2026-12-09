import { ProgressBar } from '../../components/ui/progress-bar'
import type { ProgressBarTone } from '../../components/ui/progress-bar'
import { cn } from '../../lib/cn'
import { formatPercent, formatSeconds, operationMeta } from '../stats/stats'
import type { OperationStats } from '../stats/stats'

type OperationsBreakdownProps = {
  operations: OperationStats[]
}

export function OperationsBreakdown({ operations }: OperationsBreakdownProps) {
  const results = operations.map((operation) => {
    const meta = operationMeta[operation.operation]
    const empty = operation.attempts === 0
    const tone: ProgressBarTone = empty
      ? 'neutral'
      : operation.accuracy < 0.8
        ? 'danger'
        : 'accent'

    return {
      key: operation.operation,
      ...meta,
      percent: empty ? 0 : Math.round(operation.accuracy * 100),
      time: empty ? '–' : formatSeconds(operation.average_time_ms),
      accuracy: empty ? '–' : formatPercent(operation.accuracy),
      tone,
    }
  })

  return (
    <section class="flex flex-col rounded-lg border border-line bg-surface px-6 pt-5 pb-2">
      <div class="flex items-center gap-4 pb-3">
        <h2 class="text-body font-medium text-ink">По операциям</h2>
        <span class="flex-1" />
        <span class="w-16 text-caption text-ink-muted">время</span>
        <span class="hidden w-[72px] text-caption text-ink-muted sm:block">точность</span>
      </div>

      <div class="h-px bg-grid" />

      <ul class="flex flex-col">
        {results.map((result, index) => (
          <li key={result.key} class={index === 0 ? undefined : 'border-t border-grid'}>
            <div class="flex h-[52px] items-center gap-4">
              <span
                aria-hidden="true"
                class="flex size-7 shrink-0 items-center justify-center rounded-sm bg-subtle font-mono text-math-sm text-ink-muted"
              >
                {result.symbol}
              </span>

              <span class="w-28 shrink-0 text-label text-ink">{result.label}</span>

              <ProgressBar
                class="min-w-0 flex-1"
                value={result.percent}
                label={`Точность: ${result.label.toLowerCase()}`}
                tone={result.tone}
                smooth={false}
              />

              <span
                class={cn(
                  'w-16 font-mono text-label',
                  result.tone === 'danger' ? 'text-danger' : 'text-ink',
                )}
              >
                {result.time}
              </span>
              <span class="hidden w-[72px] font-mono text-label text-ink-muted sm:block">
                {result.accuracy}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
