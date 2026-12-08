import { AnswerChip } from '../../components/ui/answer-chip'
import type { RecentAnswer } from './example'

export function RecentAnswers({ items }: { items: RecentAnswer[] }) {
  return (
    <ul class="flex min-h-9 flex-wrap items-center justify-center gap-2">
      {items.map((item, index) => (
        <li key={item.id} class={index < items.length - 2 ? 'hidden md:block' : undefined}>
          <AnswerChip result={item.correct ? 'correct' : 'wrong'}>{item.text}</AnswerChip>
        </li>
      ))}
    </ul>
  )
}
