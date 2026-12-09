import type { ComponentChildren } from 'preact'
import { cn } from '../../lib/cn'

type AnswerChipProps = {
  result: 'correct' | 'wrong'
  children: ComponentChildren
}

const marks: Record<AnswerChipProps['result'], string> = {
  correct: '✓',
  wrong: '✕',
}

const results: Record<AnswerChipProps['result'], { mark: string; background: string }> = {
  correct: { mark: 'text-positive', background: 'bg-positive-bg' },
  wrong: { mark: 'text-danger', background: 'bg-danger-bg' },
}

export function AnswerChip({ result, children }: AnswerChipProps) {
  const styles = results[result]

  return (
    <span
      class={cn(
        'inline-flex items-center gap-2 rounded-sm px-3 py-2 font-mono text-math-sm text-ink',
        styles.background,
      )}
    >
      <span aria-hidden="true" class={styles.mark}>
        {marks[result]}
      </span>
      <span class="sr-only">{result === 'correct' ? 'Верно:' : 'Ошибка:'}</span>
      {children}
    </span>
  )
}
