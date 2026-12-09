import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { usePageTitle } from '../../lib/use-page-title'
import { loadSettings } from '../profile/settings'
import { operations, type Operation } from './example'
import { Keypad } from './keypad'
import { parseOperations } from './operations'
import { RecentAnswers } from './recent-answers'
import { SessionSummary } from './session-summary'
import { TrainingExample } from './training-example'
import { TrainingHeader } from './training-header'
import { useSeriesSave } from './use-series-save'
import { useTrainingSession } from './use-training-session'

const hints = [
  { keyLabel: 'Enter', action: 'ответить' },
  { keyLabel: 'Backspace', action: 'стереть' },
  { keyLabel: 'Esc', action: 'закончить серию' },
]

export function TrainingPage() {
  usePageTitle('Тренировка — amaldar')

  const { query } = useLocation()
  // Без параметра ops или с неверным параметром в серии все операции.
  const allowed = useMemo(() => parseOperations(query.ops) ?? operations, [query.ops])

  // Ключ пересоздаёт тренировку, если операции в адресе сменились без
  // перезагрузки: иначе на экране остался бы пример из прошлого набора.
  return <TrainingSession key={allowed.join(',')} allowed={allowed} />
}

function TrainingSession({ allowed }: { allowed: Operation[] }) {
  const { route } = useLocation()
  // Настройки из профиля читаем один раз: серия идёт по правилам, с которыми началась.
  const [settings] = useState(loadSettings)
  const session = useTrainingSession(allowed, {
    exampleMs: settings.exampleSeconds * 1000,
    maxLives: settings.lives,
  })
  const exampleSeconds = settings.exampleSeconds.toFixed(1).replace('.', ',')
  const save = useSeriesSave(session.answers, session.finished)
  const answerRef = useRef<HTMLInputElement>(null)

  const focusAnswer = useCallback(() => {
    answerRef.current?.focus()
  }, [])

  useEffect(() => {
    if (session.finished) return

    // Фокус ставим в кадре после отрисовки: сразу после перехода он ещё может
    // оставаться на ссылке, из которой открыли тренировку.
    const frame = requestAnimationFrame(focusAnswer)
    return () => cancelAnimationFrame(frame)
  }, [session.example.id, session.finished, focusAnswer])

  // Пока серия идёт, цифры, Backspace и Enter работают, даже если фокус не
  // попал в поле: на части браузеров его нельзя поставить без действия
  // пользователя, и тогда первый пример не принимает ввод.
  const { finished, inputDigit, erase, submit } = session

  useEffect(() => {
    if (finished) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return

      // Поле и кнопки обрабатывают клавиши сами.
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('input, textarea, select, button, a')) return

      if (/^\d$/.test(event.key)) {
        event.preventDefault()
        inputDigit(event.key)
      } else if (event.key === 'Backspace') {
        event.preventDefault()
        erase()
      } else if (event.key === 'Enter') {
        event.preventDefault()
        submit()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [finished, inputDigit, erase, submit])

  const handleDigit = (digit: string) => {
    session.inputDigit(digit)
    focusAnswer()
  }

  const handleErase = () => {
    session.erase()
    focusAnswer()
  }

  const handleSubmit = () => {
    session.submit()
    focusAnswer()
  }

  // Серию с ответами крестик заканчивает, чтобы она сохранилась. Уйти на
  // главную можно из итогов. Без ответов сохранять нечего, уходим сразу.
  const handleClose = () => {
    if (session.answers.length > 0) session.endSeries()
    else route('/app')
  }

  const handleRestart = () => {
    session.restart()
    focusAnswer()
  }

  return (
    <div class="relative flex min-h-dvh flex-col bg-surface grid-paper">
      <h1 class="sr-only">Тренировка устного счёта</h1>

      <TrainingHeader
        solved={session.solved}
        lives={session.lives}
        maxLives={settings.lives}
        exampleSeconds={settings.exampleSeconds}
        elapsedMs={session.elapsed}
        onClose={handleClose}
      />

      <main class="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-4 py-6 md:gap-8">
        <p
          id="training-rule"
          class="text-center text-[13px] leading-[1.45] text-ink-muted md:text-label"
        >
          <span class="md:hidden">{exampleSeconds} с на пример</span>
          <span class="hidden md:inline">
            {exampleSeconds} с на пример · ошибка или конец времени снимают жизнь
          </span>
        </p>

        <TrainingExample
          example={session.example}
          answer={session.answer}
          inputRef={answerRef}
          onInput={session.changeAnswer}
          onSubmit={handleSubmit}
          onEscape={session.endSeries}
        />

        {settings.showRecent ? <RecentAnswers items={session.recent} /> : null}
      </main>

      <footer class="hidden items-center justify-center gap-6 pb-8 md:flex">
        {hints.map((hint) => (
          <p key={hint.keyLabel} class="flex items-center gap-2">
            <kbd class="rounded-sm border border-line bg-page px-2 py-0.5 font-mono text-[12px] leading-[1.45] text-ink-muted">
              {hint.keyLabel}
            </kbd>
            <span class="text-[13px] leading-[1.45] text-ink-muted">{hint.action}</span>
          </p>
        ))}
      </footer>

      <Keypad onDigit={handleDigit} onErase={handleErase} onSubmit={handleSubmit} />

      {session.finished ? (
        <SessionSummary
          solved={session.solved}
          mistakes={session.mistakes}
          saveStatus={save.status}
          onRetry={save.retry}
          onRestart={handleRestart}
        />
      ) : null}

      <p role="status" aria-live="polite" class="sr-only">
        {session.announcement}
      </p>
    </div>
  )
}
