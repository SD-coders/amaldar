const related = [
  { example: '8 × 7', time: '6,1 с · 75 %', width: 'w-3/4' },
  { example: '56 ÷ 7', time: '4,8 с · 85 %', width: 'w-[85%]' },
  { example: '56 ÷ 8', time: '3,4 с · 95 %', width: 'w-[95%]' },
]

// Декоративная карточка разбора одной пары
export function PairReviewMockup() {
  return (
    <div
      aria-hidden="true"
      class="flex w-full flex-col gap-5 rounded-lg bg-surface p-5 sm:p-7 xl:w-[520px] xl:shrink-0"
    >
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span class="font-mono text-caption text-ink-muted">умножение · медленная пара</span>
        <span class="font-mono text-xs text-danger">медленнее нормы в 1,7 раза</span>
      </div>
      <p class="font-mono text-[36px] leading-[1.15] font-medium text-ink sm:text-5xl">7 × 8 = 56</p>
      <p class="text-label text-ink-muted">
        Этот пример занимает у вас на 2,9 с больше среднего по таблице. Чаще всего вы отвечаете 54.
      </p>
      <div class="h-px bg-grid" />
      <p class="font-mono text-caption text-ink-muted">связанные примеры</p>
      <ul class="flex flex-col gap-3.5">
        {related.map((item) => (
          <li key={item.example} class="flex items-center gap-4">
            <span class="w-14 shrink-0 font-mono text-[15px] text-ink">{item.example}</span>
            <span class="h-1 flex-1 rounded-[2px] bg-subtle">
              <span class={`block h-1 rounded-[2px] bg-line ${item.width}`} />
            </span>
            <span class="w-24 shrink-0 text-right font-mono text-caption text-ink-muted">{item.time}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
