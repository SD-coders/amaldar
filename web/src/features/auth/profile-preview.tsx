import { AnswerChip } from '../../components/ui/answer-chip'
import { ProgressBar, type ProgressBarTone } from '../../components/ui/progress-bar'
import { PreviewPanel } from './preview-panel'

type Operation = {
  label: string
  summary: string
  percent: number
  tone: ProgressBarTone
}

const operations: Operation[] = [
  { label: 'Деление', summary: '14% ошибок · 3,6 с', percent: 70, tone: 'accent' },
  { label: 'Умножение', summary: '8% ошибок · 2,4 с', percent: 40, tone: 'neutral' },
  { label: 'Вычитание', summary: '6% ошибок · 2,1 с', percent: 30, tone: 'neutral' },
  { label: 'Сложение', summary: '3% ошибок · 1,8 с', percent: 15, tone: 'neutral' },
]

const mistakes = ['54 ÷ 6 = 8', '56 ÷ 7 = 9', '42 ÷ 7 = 7']

export function ProfilePreview() {
  return (
    <PreviewPanel>
      <div class="flex flex-col gap-3">
        <p class="text-display font-medium text-ink">
          Профиль покажет,
          <br />
          где вы ошибаетесь
        </p>
        <span class="font-mono text-math-sm text-ink-muted">Последние 7 дней · 140 примеров</span>
      </div>

      <ul class="flex flex-col gap-5">
        {operations.map((operation) => (
          <li key={operation.label} class="flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2">
              <span class="text-body text-ink">{operation.label}</span>
              <span class="font-mono text-math-sm text-ink-muted">{operation.summary}</span>
            </div>
            <ProgressBar
              value={operation.percent}
              label={`Доля ошибок: ${operation.label.toLowerCase()}`}
              tone={operation.tone}
            />
          </li>
        ))}
      </ul>

      <div class="flex flex-col gap-3">
        <span class="text-label font-medium text-ink-muted">Частые ошибки</span>
        <ul class="flex flex-wrap gap-3">
          {mistakes.map((example) => (
            <li key={example}>
              <AnswerChip result="wrong">{example}</AnswerChip>
            </li>
          ))}
        </ul>
      </div>
    </PreviewPanel>
  )
}
