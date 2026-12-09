import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import {
  createExample,
  exampleText,
  type Example,
  type Operation,
  type RecentAnswer,
  type SeriesAnswer,
} from './example'

// Больше ответов в одной серии сервер не принимает.
export const MAX_ANSWERS = 500

const RECENT_LIMIT = 4

export type SessionRules = {
  // Время на пример в миллисекундах. Сервер принимает не больше 10 000.
  exampleMs: number
  maxLives: number
}

export function useTrainingSession(allowed: Operation[], { exampleMs, maxLives }: SessionRules) {
  const [example, setExample] = useState<Example>(() => createExample(allowed))
  const [answer, setAnswer] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [solved, setSolved] = useState(0)
  const [lives, setLives] = useState(maxLives)
  const [recent, setRecent] = useState<RecentAnswer[]>([])
  const [answers, setAnswers] = useState<SeriesAnswer[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [finished, setFinished] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const handledExample = useRef<number | null>(null)
  // Когда показан текущий пример. Из него считаются таймер и time_ms ответа.
  const startedAt = useRef(performance.now())

  const showExample = useCallback((next: Example) => {
    startedAt.current = performance.now()
    setAnswer('')
    setElapsed(0)
    setExample(next)
  }, [])

  // given равен null, если время на пример вышло.
  const finishAnswer = useCallback(
    (given: number | null) => {
      if (handledExample.current === example.id) return
      handledExample.current = example.id

      const task = exampleText(example)
      const correct = given === example.answer
      const message =
        given === null
          ? `Время вышло. Правильный ответ: ${example.answer}`
          : correct
            ? 'Верно'
            : `Ошибка. Правильный ответ: ${example.answer}`
      const timeMs =
        given === null
          ? exampleMs
          : Math.min(Math.round(performance.now() - startedAt.current), exampleMs)
      const nextAnswers = [
        ...answers,
        { operation: example.operation, a: example.a, b: example.b, given, time_ms: timeMs },
      ]
      const nextLives = correct ? lives : lives - 1

      setAnswers(nextAnswers)
      setRecent((items) =>
        [...items, { id: example.id, text: `${task} = ${given ?? '?'}`, correct }].slice(-RECENT_LIMIT),
      )
      if (correct) setSolved((value) => value + 1)
      if (!correct) setMistakes((value) => value + 1)
      setLives(nextLives)

      if (nextLives <= 0 || nextAnswers.length >= MAX_ANSWERS) {
        setAnnouncement(`${message} Серия закончена.`)
        setFinished(true)
        return
      }

      const next = createExample(allowed, task)
      showExample(next)
      setAnnouncement(`${message} Следующий пример: ${exampleText(next)}`)
    },
    [allowed, answers, example, exampleMs, lives, showExample],
  )

  useEffect(() => {
    if (finished) return

    const timer = window.setInterval(() => {
      const value = performance.now() - startedAt.current

      if (value >= exampleMs) {
        window.clearInterval(timer)
        setElapsed(exampleMs)
        finishAnswer(null)
        return
      }

      setElapsed(value)
    }, 50)

    return () => window.clearInterval(timer)
  }, [exampleMs, finishAnswer, finished])

  const submit = useCallback(() => {
    if (finished || answer === '') return
    finishAnswer(Number(answer))
  }, [answer, finishAnswer, finished])

  const inputDigit = useCallback(
    (digit: string) => {
      if (finished) return
      setAnswer((value) => (value.length >= 3 ? value : value + digit))
    },
    [finished],
  )

  const changeAnswer = useCallback((value: string) => {
    setAnswer(value.replace(/\D/g, '').slice(0, 3))
  }, [])

  const erase = useCallback(() => {
    setAnswer((value) => value.slice(0, -1))
  }, [])

  const endSeries = useCallback(() => {
    setFinished(true)
  }, [])

  const restart = useCallback(() => {
    handledExample.current = null
    showExample(createExample(allowed))
    setSolved(0)
    setLives(maxLives)
    setRecent([])
    setAnswers([])
    setMistakes(0)
    setFinished(false)
    setAnnouncement('')
  }, [allowed, maxLives, showExample])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      endSeries()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [endSeries])

  return {
    example,
    answer,
    elapsed,
    solved,
    lives,
    recent,
    answers,
    mistakes,
    finished,
    announcement,
    submit,
    inputDigit,
    changeAnswer,
    erase,
    endSeries,
    restart,
  }
}
