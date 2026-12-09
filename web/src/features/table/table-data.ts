import type { PairStats } from '../stats/stats'

// Статистика по одной паре множителей: строка a, столбец b.
// 7 × 8 и 8 × 7 остаются разными парами, как их и отдаёт GET /api/stats.
export type PairStat = {
  a: number
  b: number
  attempts: number
  correct: number
  // Среднее время ответа в миллисекундах.
  avgMs: number
  // Самый частый неверный ответ, если сервер когда-нибудь начнёт его отдавать.
  topWrong?: number
}

export const TABLE_SIZE = 10

export function pairStatsFromApi(pairs: PairStats[]): PairStat[] {
  return pairs
    .filter((pair) => pair.attempts > 0)
    .map((pair) => ({
      a: pair.a,
      b: pair.b,
      attempts: pair.attempts,
      correct: pair.correct,
      avgMs: pair.average_time_ms,
    }))
}
