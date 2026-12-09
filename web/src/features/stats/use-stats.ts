import { useCallback, useEffect, useState } from 'preact/hooks'
import { ApiError } from '../../lib/api'
import { clearUser } from '../auth/session'
import { fetchStats, type Stats } from './stats'

export type StatsState =
  | { status: 'loading' }
  | { status: 'ready'; data: Stats }
  | { status: 'error'; code: string }

// Загружает статистику один раз при открытии страницы и даёт повторить запрос.
export function useStats() {
  const [state, setState] = useState<StatsState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })

    fetchStats()
      .then((data) => {
        if (!cancelled) setState({ status: 'ready', data })
      })
      .catch((error) => {
        if (cancelled) return
        const code = error instanceof ApiError ? error.code : 'network_error'
        // Сессия истекла: страницы под RequireUser сами уведут на вход.
        if (code === 'authentication_required') clearUser()
        setState({ status: 'error', code })
      })

    return () => {
      cancelled = true
    }
  }, [attempt])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])
  return { state, retry }
}
