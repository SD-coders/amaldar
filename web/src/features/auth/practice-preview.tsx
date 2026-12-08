import { AnswerChip } from '../../components/ui/answer-chip'
import { ProgressBar } from '../../components/ui/progress-bar'

export function PracticePreview() {
  return (
    <div class="flex h-full w-full flex-col justify-center bg-surface px-12 py-16 grid-paper">
      <div class="mx-auto flex w-full max-w-[544px] flex-col gap-8">
        <p class="text-display font-medium text-ink">
          Считайте быстрее.
          <br />
          Разбирайте свои ошибки
        </p>

        <div class="flex flex-col gap-2">
          <span class="font-mono text-math-sm text-ink-muted">12 из 20</span>
          <ProgressBar value={12} max={20} label="Решено примеров" />
        </div>

        <div class="flex flex-col gap-1">
          <span class="font-mono text-math-xl font-medium text-ink">47 + 38</span>
          <span class="font-mono text-math-xl font-medium text-accent">= 85_</span>
        </div>

        <ul class="flex flex-wrap gap-3">
          <li>
            <AnswerChip result="correct">6 × 7 = 42</AnswerChip>
          </li>
          <li>
            <AnswerChip result="correct">81 − 29 = 52</AnswerChip>
          </li>
          <li>
            <AnswerChip result="wrong">54 ÷ 6 = 8</AnswerChip>
          </li>
        </ul>

        <p class="font-mono text-math-sm text-ink-muted">Правильно: 54 ÷ 6 = 9</p>
      </div>
    </div>
  )
}
