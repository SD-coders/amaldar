import { AnswerChip } from '../../components/ui/answer-chip'

// Декоративный лист тренировки на клетчатой бумаге, чуть повёрнутый
export function TrainingCardMockup() {
  return (
    <div aria-hidden="true" class="w-full max-w-[520px] pb-6 xl:w-[520px] xl:shrink-0">
      <div class="grid-paper flex min-h-[420px] origin-top-left rotate-[1.2deg] flex-col justify-between overflow-hidden rounded-lg border border-line bg-surface p-5 sm:min-h-[460px] sm:p-8">
        <div class="flex items-center justify-between font-mono text-caption">
          <span class="text-ink-muted">Серия 1 · пример 4 из 10</span>
          <span class="text-accent">6,4 с</span>
        </div>

        <div class="flex flex-col items-center gap-8">
          <div class="flex items-center gap-3 font-mono text-[32px] leading-none sm:gap-5 sm:text-[64px]">
            <span class="font-medium text-ink">47 + 38</span>
            <span class="text-ink-muted">=</span>
            <span class="flex items-center gap-1.5 font-medium text-accent">
              85
              <span class="h-7 w-1 bg-accent sm:h-[52px]" />
            </span>
          </div>
          <ul class="flex flex-wrap justify-center gap-2">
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
        </div>

        <div class="flex flex-col gap-4 bg-surface">
          <div class="h-px bg-grid" />
          <p class="font-mono text-caption text-ink-muted">Enter — ответить · Esc — закончить серию</p>
        </div>
      </div>
    </div>
  )
}
