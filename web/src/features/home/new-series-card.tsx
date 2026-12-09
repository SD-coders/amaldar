import { ButtonLink } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { operations } from './home-data'

export function NewSeriesCard() {
  return (
    <section class="flex flex-col gap-8 rounded-lg border border-line bg-surface p-6 sm:p-8 lg:flex-row lg:items-center lg:gap-12">
      <div class="flex flex-1 flex-col gap-4">
        <p class="font-mono text-caption text-ink-muted">3–5 минут · 3 жизни</p>

        <h1 class="text-display font-medium text-ink">Новая серия</h1>

        <p class="max-w-[560px] text-body text-ink-muted">
          10 секунд на пример. Меню и графики скрыты до конца серии, чтобы ничего не отвлекало от
          счёта.
        </p>

        <ul class="flex flex-wrap gap-2 pt-2" aria-label="Операции в серии">
          {operations.map((operation) => (
            <li
              key={operation.label}
              class={cn(
                'flex items-center gap-2 rounded-md border px-3.5 py-2',
                operation.included ? 'border-accent bg-subtle' : 'border-line bg-surface',
              )}
            >
              <span
                aria-hidden="true"
                class={cn(
                  'font-mono text-math-sm',
                  operation.included ? 'text-accent' : 'text-ink-muted',
                )}
              >
                {operation.symbol}
              </span>
              <span class={cn('text-label', operation.included ? 'text-ink' : 'text-ink-muted')}>
                {operation.label}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div class="flex w-full flex-col gap-3 lg:w-64 lg:shrink-0">
        <ButtonLink href="/practice">Начать серию</ButtonLink>
        <ButtonLink variant="secondary" href="/practice">
          Отработать ошибки · 6
        </ButtonLink>
      </div>
    </section>
  )
}
