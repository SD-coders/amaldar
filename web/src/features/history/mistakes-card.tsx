import { ButtonLink } from '../../components/ui/button'
import { examplesForms, formatInt, pluralRu, type FrequentMistake } from './history-stats'

type MistakesCardProps = {
  top: FrequentMistake[]
  distinct: number
}

export function MistakesCard({ top, distinct }: MistakesCardProps) {
  return (
    <section class="rounded-lg border border-line bg-surface px-6 pt-5 pb-6">
      <div class="flex items-center justify-between gap-4">
        <h2 class="text-body font-medium text-ink">Частые ошибки</h2>
        {distinct > 0 ? (
          <span class="font-mono text-caption text-ink-muted">
            {formatInt(top.length)} {pluralRu(top.length, examplesForms)}
          </span>
        ) : null}
      </div>

      {distinct === 0 ? (
        <p class="mt-4 text-label text-ink-muted">За этот период ошибок нет.</p>
      ) : (
        <>
          <ul class="mt-2 flex flex-col">
            {top.map((item) => (
              <li key={item.example} class="flex h-9 items-center justify-between gap-4">
                <span class="font-mono text-label text-ink">{item.example}</span>
                <span class="font-mono text-caption text-ink-muted">
                  <span class="sr-only">ошибок: </span>
                  <span aria-hidden="true">× </span>
                  {item.count}
                </span>
              </li>
            ))}
          </ul>
          <div class="mt-4 border-t border-grid pt-4">
            <ButtonLink variant="secondary" href="/practice" class="w-full">
              Отработать ошибки · {distinct}
            </ButtonLink>
          </div>
        </>
      )}
    </section>
  )
}
