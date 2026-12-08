import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import { createExample, exampleText, type Example, type RecentAnswer } from './example'

export const EXAMPLE_SECONDS = 10
export const MAX_LIVES = 3

const EXAMPLE_MS = EXAMPLE_SECONDS * 1000
const RECENT_LIMIT = 4

export function useTrainingSession() {
  const [example, setExample] = useState<Example>(() => createExample())
  const [answer, setAnswer] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const [solved, setSolved] = useState(0)
  const [lives, setLives] = useState(MAX_LIVES)
  const [recent, setRecent] = useState<RecentAnswer[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [finished, setFinished] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const handledExample = useRef<number | null>(null)

  const finishAnswer = useCallback(
    (correct: boolean, text: string, message: string) => {
      if (handledExample.current === example.id) return
      handledExample.current = example.id

      const nextLives = correct ? lives : lives - 1

      setRecent((items) => [...items, { id: example.id, text, correct }].slice(-RECENT_LIMIT))
      if (correct) setSolved((value) => value + 1)
      if (!correct) setMistakes((value) => value + 1)
      setLives(nextLives)

      if (nextLives <= 0) {
        setAnnouncement(`${message} Серия закончена.`)
        setFinished(true)
        return
      }

      const next = createExample(exampleText(example))
      setAnswer('')
      setElapsed(0)
      setExample(next)
      setAnnouncement(`${message} Следующий пример: ${exampleText(next)}`)
    },
    [example, lives],
  )

  useEffect(() => {
    if (finished) return

    const startedAt = performance.now()
    const timer = window.setInterval(() => {
      const value = performance.now() - startedAt

      if (value >= EXAMPLE_MS) {
        window.clearInterval(timer)
        setElapsed(EXAMPLE_MS)
        finishAnswer(false, `${exampleText(example)} = ?`, `Время вышло. Правильный ответ: ${example.answer}`)
        return
      }

      setElapsed(value)
    }, 50)

    return () => window.clearInterval(timer)
  }, [example, finishAnswer, finished])

  const submit = useCallback(() => {
    if (finished || answer === '') return

    const correct = Number(answer) === example.answer
    finishAnswer(
      correct,
      `${exampleText(example)} = ${answer}`,
      correct ? 'Верно' : `Ошибка. Правильный ответ: ${example.answer}`,
    )
  }, [answer, example, finishAnswer, finished])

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
    setExample(createExample())
    setAnswer('')
    setElapsed(0)
    setSolved(0)
    setLives(MAX_LIVES)
    setRecent([])
    setMistakes(0)
    setFinished(false)
    setAnnouncement('')
  }, [])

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
