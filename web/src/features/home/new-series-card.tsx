import { useState } from 'preact/hooks'
import { ButtonLink } from '../../components/ui/button'
import { cn } from '../../lib/cn'
import { operations, type Operation } from '../practice/example'
import { loadSavedOperations, practiceHref, saveOperations } from '../practice/operations'

import { weakKeys } from '../practice/task-selection'
import { useSkillProfile } from '../practice/use-skill-profile'

const labels: Record<Operation, { symbol: string; label: string }> = {
  add: { symbol: '+', label: 'Сложение' },
  subtract: { symbol: '−', label: 'Вычитание' },
  multiply: { symbol: '×', label: 'Умножение' },
  divide: { symbol: '÷', label: 'Деление' },
}

export function NewSeriesCard() {
  const [selected, setSelected] = useState<Operation[]>(loadSavedOperations)

  const { profile } = useSkillProfile()
  const count = weakKeys(profile, selected).size

  const toggle = (operation: Operation) => {
    const included = selected.includes(operation)
    // Последнюю включённую операцию выключить нельзя: серия без операций пуста.
    if (included && selected.length === 1) return

    const next = operations.filter((item) =>
      item === operation ? !included : selected.includes(item),
    )
    setSelected(next)
    saveOperations(next)
  }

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
          {operations.map((operation) => {
            const included = selected.includes(operation)
            const locked = included && selected.length === 1
            const { symbol, label } = labels[operation]

            return (
              <li key={operation}>
                <button
                  type="button"
                  aria-pressed={included}
                  aria-disabled={locked || undefined}
                  aria-describedby={locked ? 'operations-rule' : undefined}
                  onClick={() => toggle(operation)}
                  class={cn(
                    'flex items-center gap-2 rounded-md border px-3.5 py-2 transition-colors',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
                    included
                      ? 'border-accent bg-subtle'
                      : 'border-line bg-surface hover:bg-subtle',
                    locked && 'cursor-default',
                  )}
                >
                  <span
                    aria-hidden="true"
                    class={cn('font-mono text-math-sm', included ? 'text-accent' : 'text-ink-muted')}
                  >
                    {symbol}
                  </span>
                  <span class={cn('text-label', included ? 'text-ink' : 'text-ink-muted')}>
                    {label}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <p id="operations-rule" class="sr-only">
          Хотя бы одна операция должна остаться в серии
        </p>
      </div>

      <div class="flex w-full flex-col gap-3 lg:w-64 lg:shrink-0">
        <ButtonLink href={practiceHref(selected)}>Начать серию</ButtonLink>
        {count > 0 && (
          <ButtonLink variant="secondary" href={`/practice?mode=review&ops=${selected.join(',')}`}>
            Отработать ошибки · {count}
          </ButtonLink>
        )}
      </div>
    </section>
  )
}
