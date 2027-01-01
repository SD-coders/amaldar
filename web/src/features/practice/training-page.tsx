import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { usePageTitle } from '../../lib/use-page-title'
import { loadSettings } from '../profile/settings'
import { operations, type Operation } from './example'
import { Keypad } from './keypad'
import { createReview, weakKeys } from './task-selection'
import type { Review } from './task-selection'
import type { SkillCache } from './profile-sync'
import { useSkillProfile } from './use-skill-profile'
import { loadSavedOperations, parseOperations, practiceHref } from './operations'
import { createPairSeries, parsePair } from './pair-series'
import type { Pair } from './pair-series'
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
  const { query } = useLocation()
  const pair = useMemo(() => parsePair(query.pair), [query.pair])
  const review = !pair && query.mode === 'review'
  usePageTitle(
    pair
      ? `Тренировка ${pair.a} × ${pair.b} — amaldar`
      : review ? 'Отработка ошибок — amaldar' : 'Тренировка — amaldar',
  )
  const [round, setRound] = useState(0)
  const allowed = useMemo(
    () => parseOperations(query.ops) ?? (review ? loadSavedOperations() : operations),
    [query.ops, review],
  )
  const cache = useSkillProfile()
  const key = [round, review, pair?.a, pair?.b, ...allowed].join(',')
  if (review && !cache.ready && !weakKeys(cache.profile, allowed).size) {
    return <main class="p-8 text-center text-ink-muted">Загружаем ошибки…</main>
  }
  return (
    <PracticeStart
      key={key}
      allowed={allowed}
      review={review}
      pair={pair}
      cache={cache}
      onRestart={() => setRound(value => value + 1)}
    />
  )
}

type PracticeProps = {
  allowed: Operation[]
  cache: SkillCache
  pair: Pair | null
  onRestart: () => void
}

function PracticeStart({ allowed, cache, review, pair, onRestart }: PracticeProps & { review: boolean }) {
  // Пустой экран может получить ошибки после восстановления сети.
  // Фиксируем набор только с момента начала разбора.
  const plan = useRef<Review | undefined>(undefined)
  if (review && !plan.current) {
    const candidate = createReview(cache.profile, allowed)
    if (candidate.targets.size) plan.current = candidate
  }
  if (review && !plan.current) {
    return (
      <main class="flex min-h-dvh flex-col items-center justify-center gap-5 bg-page text-ink">
        <h1 class="text-display">Пока нет ошибок для повтора</h1>
        <a class="text-accent underline" href={practiceHref(allowed)}>Начать обычную серию</a>
      </main>
    )
  }
  return (
    <TrainingSession
      allowed={allowed}
      cache={cache}
      review={plan.current}
      pair={pair}
      onRestart={onRestart}
    />
  )
}

function TrainingSession({ allowed, cache, review, pair, onRestart }: PracticeProps & { review?: Review }) {
  const { route } = useLocation()
  // Настройки из профиля читаем один раз: серия идёт по правилам, с которыми началась.
  const [settings] = useState(loadSettings)
  const [tasks] = useState(() => (pair ? createPairSeries(pair, Math.random) : undefined))
  const session = useTrainingSession(allowed, {
    exampleMs: settings.exampleSeconds * 1000,
    maxLives: settings.lives,
  }, cache, review, tasks)
  const exampleSeconds = settings.exampleSeconds.toFixed(1).replace('.', ',')
  const position = tasks ? `Пример ${session.example.id} из ${tasks.length} · ` : ''
  const save = useSeriesSave(session.answers, session.finished, cache)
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

  return (
    <div class="relative flex min-h-dvh flex-col bg-surface grid-paper">
      <h1 class="sr-only">
        {pair
          ? `Тренировка пары ${pair.a} × ${pair.b}`
          : review ? 'Отработка ошибок' : 'Тренировка устного счёта'}
      </h1>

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
          <span class="md:hidden">{position}{exampleSeconds} с на пример</span>
          <span class="hidden md:inline">
            {position}{exampleSeconds} с на пример · ошибка или конец времени снимают жизнь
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
          onRestart={onRestart}
        />
      ) : null}

      <p role="status" aria-live="polite" class="sr-only">
        {session.announcement}
      </p>
    </div>
  )
}
