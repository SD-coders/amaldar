import { useEffect, useRef } from 'preact/hooks'
import { Button, ButtonLink } from '../../components/ui/button'
import { TextLink } from '../../components/ui/text-link'
import type { SaveStatus } from './use-series-save'

type SessionSummaryProps = {
  solved: number
  mistakes: number
  saveStatus: SaveStatus
  onRetry: () => void
  onRestart: () => void
}

export function SessionSummary({ solved, mistakes, saveStatus, onRetry, onRestart }: SessionSummaryProps) {
  const primaryRef = useRef<HTMLButtonElement>(null)
  // Пока серия отправляется, новую не начинаем: если запрос упадёт,
  // серия пропадёт без предупреждения.
  const pending = saveStatus === 'idle' || saveStatus === 'saving'
  const failed = saveStatus === 'error'

  // Кнопка «Новая серия» недоступна, пока идёт отправка, и теряет фокус.
  // Когда отправка закончилась, возвращаем фокус на главное действие.
  useEffect(() => {
    if (!pending) primaryRef.current?.focus()
  }, [pending, failed])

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

          <SaveMessage status={saveStatus} />
        </div>

        <div class="mt-6 flex flex-col gap-3">
          {failed ? (
            <Button ref={primaryRef} autoFocus onClick={onRetry}>
              Повторить
            </Button>
          ) : null}
          <Button
            ref={failed ? undefined : primaryRef}
            variant={failed ? 'secondary' : 'primary'}
            autoFocus={!failed}
            disabled={pending}
            onClick={onRestart}
          >
            Новая серия
          </Button>
          <ButtonLink variant="secondary" href="/app">
            На главную
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}

function SaveMessage({ status }: { status: SaveStatus }) {
  if (status === 'error') {
    return (
      <p role="alert" class="text-caption text-danger">
        Не удалось сохранить серию. Если начать новую или уйти, эта серия пропадёт.
      </p>
    )
  }

  // Контейнер с role="status" есть всегда, чтобы экранный диктор прочитал,
  // как прошло сохранение.
  return (
    <p role="status" class="text-caption text-ink-muted empty:hidden">
      {status === 'saving' ? 'Сохраняем…' : null}
      {status === 'saved' ? 'Серия сохранена' : null}
      {status === 'guest' ? (
        <>
          Чтобы сохранять результаты, <TextLink href="/login">войдите</TextLink>.
        </>
      ) : null}
    </p>
  )
}
