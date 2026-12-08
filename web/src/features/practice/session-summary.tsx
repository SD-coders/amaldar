import { Button, ButtonLink } from '../../components/ui/button'

type SessionSummaryProps = {
  solved: number
  mistakes: number
  onRestart: () => void
}

export function SessionSummary({ solved, mistakes, onRestart }: SessionSummaryProps) {
  return (
    <div class="absolute inset-0 z-10 flex items-center justify-center bg-page/85 p-6 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-title"
        class="w-full max-w-[360px] rounded-lg border border-line bg-surface p-6"
      >
        <div class="flex flex-col items-center gap-6 text-center">
          <h2 id="session-title" class="text-title font-semibold text-ink">
            Серия закончена
          </h2>

          <div class="flex items-center gap-8">
            <div class="flex flex-col items-center gap-1">
              <span class="text-caption text-ink-muted">Решено</span>
              <span class="font-mono text-math-md font-medium text-accent">{solved}</span>
            </div>
            <div class="flex flex-col items-center gap-1">
              <span class="text-caption text-ink-muted">Ошибки</span>
              <span class="font-mono text-math-md font-medium text-ink">{mistakes}</span>
            </div>
          </div>
        </div>

        <div class="mt-6 flex flex-col gap-3">
          <Button autoFocus onClick={onRestart}>
            Новая серия
          </Button>
          <ButtonLink variant="secondary" href="/">
            На главную
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}
