import type { Series } from './history-data'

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
  return `${percent} %`
}

export function accuracyPercent(correct: number, examples: number): number {
  return examples === 0 ? 0 : Math.round((correct / examples) * 100)
}

export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1).replace('.', ',')} с`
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
  rows: Series[]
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

export const ACTIVITY_DAYS = 30

// Число серий по каждому дню за последние 30 дней.
export function activityByDay(series: Series[], now: Date): ActivityDay[] {
  const today = startOfDay(now)
  const start = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - (ACTIVITY_DAYS - 1),
  )

  const counts = new Map<string, number>()
  for (const item of series) {
    const key = dayKey(new Date(item.startedAt))
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }

  const days: ActivityDay[] = []
  for (
    let date = start;
    date <= today;
    date = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
  ) {
    const key = dayKey(date)
    days.push({ key, date, count: counts.get(key) ?? 0 })
  }
  return days
}
