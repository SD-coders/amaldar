import { cn } from '../../lib/cn'

export type Stat = {
  label: string
  value: string
  hint: string
  tone?: 'default' | 'danger'
}

export function StatCard({ label, value, hint, tone = 'default' }: Stat) {
  return (
    <div class="flex flex-col gap-2 rounded-lg border border-line bg-surface px-6 py-4">
      <span class="text-label font-medium text-ink-muted">{label}</span>
      <span
        class={cn(
          'font-mono text-math-md font-medium',
          tone === 'danger' ? 'text-danger' : 'text-ink',
        )}
      >
        {value}
      </span>
      <span class="text-caption text-ink-muted">{hint}</span>
    </div>
  )
}
