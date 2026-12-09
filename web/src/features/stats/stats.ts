import { api } from '../../lib/api'
import type { Operation } from '../practice/example'

// Ответ GET /api/stats. Числа приходят как есть, проценты лежат в долях от 1.
export type AnswerStats = {
  attempts: number
  correct: number
  accuracy: number
  average_time_ms: number
}

export type StatsTotals = AnswerStats & {
  record: number
}

export type OperationStats = AnswerStats & {
  operation: Operation
}

export type PairStats = AnswerStats & {
  operation: Operation
  a: number
  b: number
}

export type Stats = {
  totals: StatsTotals
  operations: OperationStats[]
  weak_pairs: PairStats[]
  multiplication: PairStats[]
}

export function fetchStats(): Promise<Stats> {
  return api.get<Stats>('/stats')
}

export const operationMeta: Record<Operation, { symbol: string; label: string }> = {
  add: { symbol: '+', label: 'Сложение' },
  subtract: { symbol: '−', label: 'Вычитание' },
  multiply: { symbol: '×', label: 'Умножение' },
  divide: { symbol: '÷', label: 'Деление' },
}

export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1).replace('.', ',')} с`
}

export function formatPercent(fraction: number): string {
  const percent = Math.round(fraction * 1000) / 10
  const text = Number.isInteger(percent) ? String(percent) : percent.toFixed(1).replace('.', ',')
  return `${text} %`
}

export function formatInt(value: number): string {
  return value.toLocaleString('ru-RU')
}

export function formatPair(pair: { operation: Operation; a: number; b: number }): string {
  return `${pair.a} ${operationMeta[pair.operation].symbol} ${pair.b}`
}
