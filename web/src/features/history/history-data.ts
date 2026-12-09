import { api } from '../../lib/api'

// Серия в том виде, в каком её показывают компоненты истории.
export type Series = {
  id: number
  startedAt: string
  examples: number
  correct: number
  mistakes: number
  averageTimeMs: number
}

// Ответ GET /api/series.
export type SeriesItemResponse = {
  id: number
  solved: number
  mistakes: number
  started_at: number
  answer_count: number
  average_time_ms: number
}

export type SeriesPageResponse = {
  series: SeriesItemResponse[]
  next_before: number | null
}

export function mapSeriesPage(page: SeriesPageResponse): {
  series: Series[]
  nextBefore: number | null
} {
  return {
    series: page.series.map((item) => ({
      id: item.id,
      startedAt: new Date(item.started_at).toISOString(),
      examples: item.answer_count,
      correct: item.solved,
      mistakes: item.mistakes,
      averageTimeMs: item.average_time_ms,
    })),
    nextBefore: page.next_before,
  }
}

export function fetchSeriesPage(before?: number, limit = 20): Promise<SeriesPageResponse> {
  const query = new URLSearchParams({ limit: String(limit) })
  if (before) query.set('before', String(before))
  return api.get<SeriesPageResponse>(`/series?${query.toString()}`)
}
