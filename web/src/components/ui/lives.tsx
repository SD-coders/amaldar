import { cn } from '../../lib/cn'

type LivesProps = {
  value: number
  max?: number
}

export function Lives({ value, max = 3 }: LivesProps) {
  return (
    <div role="img" aria-label={`Осталось жизней: ${value} из ${max}`} class="flex items-center gap-1.5">
      {Array.from({ length: max }, (_, index) => (
        <span
          key={index}
          class={cn('size-3.5 rounded-[2px]', index < value ? 'bg-accent' : 'border-[1.5px] border-line')}
        />
      ))}
    </div>
  )
}
