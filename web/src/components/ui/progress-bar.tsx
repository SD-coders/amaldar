import { cn } from '../../lib/cn'

type ProgressBarProps = {
  value: number
  max?: number
  label: string
  class?: string
}

export function ProgressBar({ value, max = 100, label, class: className }: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      class={cn('h-1.5 overflow-hidden rounded-full bg-grid', className)}
    >
      <div
        class="h-full rounded-full bg-accent transition-[width] duration-500 ease-out motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
