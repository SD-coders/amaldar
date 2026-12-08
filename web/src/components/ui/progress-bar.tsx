import { cn } from '../../lib/cn'

export type ProgressBarTone = 'accent' | 'neutral' | 'danger'

type ProgressBarProps = {
  value: number
  max?: number
  label: string
  tone?: ProgressBarTone
  smooth?: boolean
  class?: string
}

const tones: Record<ProgressBarTone, string> = {
  accent: 'bg-accent',
  neutral: 'bg-line',
  danger: 'bg-danger',
}

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = 'accent',
  smooth = true,
  class: className,
}: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={max}
      class={cn('h-1.5 overflow-hidden rounded-full bg-grid', className)}
    >
      <div
        class={cn(
          'h-full rounded-full',
          tones[tone],
          smooth && 'transition-[width] duration-500 ease-out motion-reduce:transition-none',
        )}
        style={{ width: `${percent}%` }}
      />
    </div>
  )
}
