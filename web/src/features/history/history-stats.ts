import type { MistakeRecord, Series } from './history-data'

export type Period = 7 | 30 | 'all'

const MS_IN_DAY = 86_400_000

const dayMonth = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
const dayMonthYear = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
const dayMonthShort = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' })
const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' })

// Склонение по числу: pluralRu(2, ['серия', 'серии', 'серий']) даёт «серии».
export function pluralRu(count: number, forms: [string, string, string]): string {
  const mod100 = count % 100
  const mod10 = count % 10
  if (mod100 >= 11 && mod100 <= 14) return forms[2]
  if (mod10 === 1) return forms[0]
  if (mod10 >= 2 && mod10 <= 4) return forms[1]
  return forms[2]
}

export const seriesForms: [string, string, string] = ['серия', 'серии', 'серий']
export const examplesForms: [string, string, string] = ['пример', 'примера', 'примеров']
export const daysForms: [string, string, string] = ['день', 'дня', 'дней']

export function countLabel(count: number, forms: [string, string, string]): string {
  return `${formatInt(count)} ${pluralRu(count, forms)}`
}

export function formatInt(value: number): string {
  return value.toLocaleString('ru-RU')
}

export function formatPercent(percent: number): string {
  return `${percent} %`
}

export function accuracyPercent(correct: number, examples: number): number {
  return examples === 0 ? 0 : Math.round((correct / examples) * 100)
}

export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1).replace('.', ',')} с`
}

export function formatTime(iso: string): string {
  return clock.format(new Date(iso))
}

export function formatShortDate(date: Date): string {
  return dayMonthShort.format(date).replace('.', '')
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

// Начало периода: полночь первого дня окна. Для «Всё» окна нет.
export function periodStart(period: Period, now: Date): Date | null {
  if (period === 'all') return null
  const today = startOfDay(now)
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - (period - 1))
}

export function filterByPeriod<T extends { startedAt: string }>(items: T[], period: Period, now: Date): T[] {
  const start = periodStart(period, now)
  if (!start) return items
  return items.filter((item) => new Date(item.startedAt) >= start)
}

export function filterMistakes(items: MistakeRecord[], period: Period, now: Date): MistakeRecord[] {
  const start = periodStart(period, now)
  if (!start) return items
  return items.filter((item) => new Date(item.at) >= start)
}

export type Totals = {
  series: number
  examples: number
  correct: number
  mistakes: number
  accuracy: number
}

export function totalsOf(series: Series[]): Totals {
  const examples = series.reduce((sum, item) => sum + item.examples, 0)
  const correct = series.reduce((sum, item) => sum + item.correct, 0)
  return {
    series: series.length,
    examples,
    correct,
    mistakes: examples - correct,
    accuracy: accuracyPercent(correct, examples),
  }
}

export function dayLabel(date: Date, now: Date): string {
  const diff = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / MS_IN_DAY)
  if (diff === 0) return `Сегодня, ${dayMonth.format(date)}`
  if (diff === 1) return `Вчера, ${dayMonth.format(date)}`
  return date.getFullYear() === now.getFullYear() ? dayMonth.format(date) : dayMonthYear.format(date)
}

export type DayGroup = {
  key: string
  label: string
  // Строки, которые сейчас видны на странице.
  rows: Series[]
  // Сводка считается по всем сериям дня, а не только по видимым.
  seriesCount: number
  examplesCount: number
}

// Группирует видимые серии по дням. Серии должны идти от новых к старым.
export function groupByDay(visible: Series[], all: Series[], now: Date): DayGroup[] {
  const totals = new Map<string, { series: number; examples: number }>()
  for (const item of all) {
    const key = dayKey(new Date(item.startedAt))
    const entry = totals.get(key) ?? { series: 0, examples: 0 }
    entry.series += 1
    entry.examples += item.examples
    totals.set(key, entry)
  }

  const groups: DayGroup[] = []
  for (const item of visible) {
    const date = new Date(item.startedAt)
    const key = dayKey(date)
    let group = groups[groups.length - 1]
    if (!group || group.key !== key) {
      const total = totals.get(key)
      group = {
        key,
        label: dayLabel(date, now),
        rows: [],
        seriesCount: total?.series ?? 0,
        examplesCount: total?.examples ?? 0,
      }
      groups.push(group)
    }
    group.rows.push(item)
  }
  return groups
}

export type ActivityDay = {
  key: string
  date: Date
  count: number
}

// Число серий по каждому дню периода, от старых к новым.
export function activityByDay(series: Series[], period: Period, now: Date): ActivityDay[] {
  const today = startOfDay(now)
  let start = periodStart(period, now)
  if (!start) {
    const oldest = series.reduce<Date | null>((min, item) => {
      const date = new Date(item.startedAt)
      return !min || date < min ? date : min
    }, null)
    start = oldest ? startOfDay(oldest) : today
  }

  const counts = new Map<string, number>()
  for (const item of series) {
    const key = dayKey(new Date(item.startedAt))
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const days: ActivityDay[] = []
  for (let date = start; date <= today; date = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)) {
    const key = dayKey(date)
    days.push({ key, date, count: counts.get(key) ?? 0 })
  }
  return days
}

export type FrequentMistake = {
  example: string
  count: number
}

export function topMistakes(items: MistakeRecord[], limit: number): { top: FrequentMistake[]; distinct: number } {
  const counts = new Map<string, number>()
  for (const item of items) counts.set(item.example, (counts.get(item.example) ?? 0) + 1)
  const sorted = [...counts].map(([example, count]) => ({ example, count })).sort((a, b) => b.count - a.count)
  return { top: sorted.slice(0, limit), distinct: sorted.length }
}

export function periodTitle(period: Period): string {
  return period === 'all' ? 'всё время' : `${period} дней`
}

export function subtitleDate(period: Period, series: Series[], now: Date): string | null {
  const start = periodStart(period, now)
  if (start) return dayMonth.format(start)
  const oldest = series[series.length - 1]
  return oldest ? dayMonth.format(new Date(oldest.startedAt)) : null
}
