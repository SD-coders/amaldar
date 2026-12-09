import type { PairStat } from './table-data'

export type TableMode = 'time' | 'errors'

// Уровень окраски: 0 нейтральный, 3 самый тёмный.
export type HeatLevel = 0 | 1 | 2 | 3

export type StatsIndex = Map<number, PairStat>

export function indexStats(stats: PairStat[]): StatsIndex {
  return new Map(stats.map((stat) => [stat.a * 100 + stat.b, stat]))
}

export function getStat(index: StatsIndex, a: number, b: number): PairStat | undefined {
  return index.get(a * 100 + b)
}

// Пороги времени из легенды макета: 3 с, 5 с, 6 с.
export const SLOW_MS = 5000
const FAST_MS = 3000
const VERY_SLOW_MS = 6000

// Пороги точности для режима «Ошибки», в процентах верных ответов.
export const ACCURACY_GOOD = 90
export const ACCURACY_OK = 80
export const ACCURACY_WEAK = 70

export function timeLevel(avgMs: number): HeatLevel {
  if (avgMs < FAST_MS) return 0
  if (avgMs < SLOW_MS) return 1
  if (avgMs <= VERY_SLOW_MS) return 2
  return 3
}

export function accuracyPercent(stat: PairStat): number {
  return Math.round((stat.correct / stat.attempts) * 100)
}

export function accuracyLevel(percent: number): HeatLevel {
  if (percent >= ACCURACY_GOOD) return 0
  if (percent >= ACCURACY_OK) return 1
  if (percent >= ACCURACY_WEAK) return 2
  return 3
}

export function levelOf(stat: PairStat | undefined, mode: TableMode): HeatLevel | null {
  if (!stat) return null
  return mode === 'time' ? timeLevel(stat.avgMs) : accuracyLevel(accuracyPercent(stat))
}

// Цвет фона и текста клетки. null значит «ещё не решали».
export function toneClass(level: HeatLevel | null): string {
  switch (level) {
    case 0:
      return 'bg-surface text-ink'
    case 1:
      return 'bg-subtle text-ink'
    case 2:
      return 'bg-danger-bg text-danger'
    case 3:
      return 'bg-[#f3d2cc] text-danger'
    default:
      return 'bg-page text-ink-muted'
  }
}

export function borderClass(level: HeatLevel | null, selected = false): string {
  if (selected) return 'border-2 border-accent'
  if (level === 0) return 'border border-grid'
  if (level === null) return 'border border-dashed border-line'
  return 'border border-transparent'
}

export function formatSeconds(ms: number): string {
  return (ms / 1000).toFixed(1).replace('.', ',')
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod100 = n % 100
  const mod10 = n % 10
  if (mod100 >= 11 && mod100 <= 14) return many
  if (mod10 === 1) return one
  if (mod10 >= 2 && mod10 <= 4) return few
  return many
}

export function formatAttempts(n: number): string {
  return `${n} ${plural(n, 'попытка', 'попытки', 'попыток')}`
}

// Текст для скринридера: цвет не единственный носитель информации.
export function describePair(a: number, b: number, stat: PairStat | undefined): string {
  if (!stat) return `${a} × ${b}: ещё не решали`
  return `${a} × ${b}: в среднем ${formatSeconds(stat.avgMs)} с, ${accuracyPercent(stat)} % верно, ${formatAttempts(stat.attempts)}`
}

// Норма: среднее время по всем парам, у которых есть попытки.
export function averageNorm(stats: PairStat[]): number | null {
  if (stats.length === 0) return null
  return stats.reduce((sum, stat) => sum + stat.avgMs, 0) / stats.length
}

export function slowestPair(stats: PairStat[]): PairStat | undefined {
  return stats.reduce<PairStat | undefined>((slowest, stat) => (!slowest || stat.avgMs > slowest.avgMs ? stat : slowest), undefined)
}

export function countSlow(stats: PairStat[]): number {
  return stats.filter((stat) => stat.avgMs > SLOW_MS).length
}

export type PairStatus = 'slow' | 'normal' | 'fast' | 'none'

export const statusLabels: Record<PairStatus, string> = {
  slow: 'медленно',
  normal: 'в норме',
  fast: 'быстро',
  none: 'нет данных',
}

export function pairStatus(stat: PairStat | undefined): PairStatus {
  if (!stat) return 'none'
  if (stat.avgMs > SLOW_MS) return 'slow'
  if (stat.avgMs < FAST_MS) return 'fast'
  return 'normal'
}
