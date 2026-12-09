import { cn } from '../../lib/cn'
import { container } from './section'

const numbers = [
  { value: '10', label: 'примеров в серии' },
  { value: '10', label: 'секунд на ответ' },
  { value: '4', label: 'операции — по одной или все' },
  { value: '0', label: 'наград, уровней и рекламы' },
]

export function Numbers() {
  return (
    <section aria-label="Цифры" class={`${container} py-12 md:py-[72px]`}>
      <ul class="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 md:gap-x-10 md:gap-y-0">
        {numbers.map((item, index) => (
          <li
            key={item.label}
            class={cn(
              'flex flex-col gap-1.5',
              index % 2 === 1 && 'border-l border-grid pl-6 md:pl-10',
              index === 2 && 'md:border-l md:border-grid md:pl-10',
            )}
          >
            <span class="font-mono text-[36px] leading-none font-medium text-accent md:text-[44px]">{item.value}</span>
            <span class="text-label text-ink-muted">{item.label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
