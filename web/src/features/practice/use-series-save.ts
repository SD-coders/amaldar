import { useCallback, useEffect, useRef, useState } from 'preact/hooks'
import { api, ApiError } from '../../lib/api'
import { clearUser, session } from '../auth/session'
import type { SkillCache } from './profile-sync'
import type { SeriesAnswer } from './example'

export type SaveStatus =
  // Серия идёт или ещё неизвестно, вошёл ли пользователь.
  | 'idle'
  // В серии нет ни одного ответа, отправлять нечего.
  | 'empty'
  // Гостю серию не отправляем.
  | 'guest'
  | 'saving'
  | 'saved'
  | 'error'

type SavedSeries = {
  id: number
  solved: number
  mistakes: number
}

// Отправляет законченную серию на сервер, если пользователь вошёл.
export function useSeriesSave(answers: SeriesAnswer[], finished: boolean, cache: SkillCache) {
  const [status, setStatus] = useState<SaveStatus>('idle')
  // Номер запроса. Ответ, пришедший после «Новой серии», уже не про неё.
  const attempt = useRef(0)
  const sessionStatus = session.value.status

  const save = useCallback(async () => {
    const current = ++attempt.current
    setStatus('saving')

    try {
      await cache.saveSeries(answers.length, () => api.post<SavedSeries>('/series', { answers }))
      if (current === attempt.current) setStatus('saved')
    } catch (error) {
      if (current !== attempt.current) return
      if (error instanceof ApiError && error.code === 'authentication_required') {
        // Сессия истекла во время тренировки.
        clearUser()
        setStatus('guest')
        return
      }
      setStatus('error')
    }
  }, [answers, cache])

  useEffect(() => {
    if (finished) return
    attempt.current++
    setStatus('idle')
  }, [finished])

  useEffect(() => {
    if (!finished || status !== 'idle' || sessionStatus === 'loading') return

    if (answers.length === 0) {
      setStatus('empty')
    } else if (sessionStatus === 'guest') {
      setStatus('guest')
    } else {
      // При ошибке проверки сессии всё равно пробуем: сервер мог ожить.
      void save()
    }
  }, [answers.length, finished, save, sessionStatus, status])

  return { status, retry: save }
}
