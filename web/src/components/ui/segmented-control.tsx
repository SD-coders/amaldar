import type { ComponentChildren } from 'preact'
import { cn } from '../../lib/cn'

export type SegmentedOption<T extends string | number> = {
  value: T
  label: ComponentChildren
}

type SegmentedControlProps<T extends string | number> = {
  // Подпись группы для скринридера, например «Период».
  label: string
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  // Числа в вариантах («10 с», «3») набираются моноширинным шрифтом.
  mono?: boolean
  class?: string
}

// Переключатель из макетов истории, таблицы и профиля. Каждый вариант это
// кнопка с aria-pressed, выбранный вариант нажат.
export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  mono = false,
  class: className,
}: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={label} class={cn('inline-flex gap-1 rounded-md bg-subtle p-1', className)}>
      {options.map((option) => {
        const selected = option.value === value

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            class={cn(
              'rounded-[6px] border px-3.5 py-1.5 text-label transition-colors',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
              mono && 'font-mono',
              selected
                ? 'border-line bg-surface font-medium text-ink'
                : 'border-transparent text-ink-muted hover:text-ink',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
