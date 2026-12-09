import { useCallback, useEffect, useState } from 'preact/hooks'
import { ApiError } from '../../lib/api'
import { clearUser } from '../auth/session'
import { fetchSeriesPage, mapSeriesPage, type Series } from './history-data'

export type HistoryStatus = 'loading' | 'ready' | 'error'

// Загружает первую страницу истории и догружает следующие по курсору before.
export function useSeriesHistory() {
  const [status, setStatus] = useState<HistoryStatus>('loading')
  const [series, setSeries] = useState<Series[]>([])
  const [nextBefore, setNextBefore] = useState<number | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setSeries([])
    setNextBefore(null)
    setMoreError(false)

    fetchSeriesPage()
      .then((page) => {
        if (cancelled) return
        const mapped = mapSeriesPage(page)
        setSeries(mapped.series)
        setNextBefore(mapped.nextBefore)
        setStatus('ready')
      })
      .catch((error) => {
        if (cancelled) return
        if (error instanceof ApiError && error.code === 'authentication_required') clearUser()
        setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [attempt])

  const loadMore = useCallback(async () => {
    if (loadingMore || nextBefore === null) return
    setLoadingMore(true)
    setMoreError(false)

    try {
      const page = await fetchSeriesPage(nextBefore)
      const mapped = mapSeriesPage(page)
      setSeries((current) => {
        const seen = new Set(current.map((item) => item.id))
        return [...current, ...mapped.series.filter((item) => !seen.has(item.id))]
      })
      setNextBefore(mapped.nextBefore)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'authentication_required') {
        clearUser()
        return
      }
      setMoreError(true)
    } finally {
      setLoadingMore(false)
    }
  }, [loadingMore, nextBefore])

  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  return { status, series, nextBefore, loadingMore, moreError, loadMore, retry }
}
