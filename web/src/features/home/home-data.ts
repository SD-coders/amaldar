import type { ProgressBarTone } from '../../components/ui/progress-bar'

export type Stat = {
  label: string
  value: string
  hint: string
  tone?: 'default' | 'danger'
}

export const stats: Stat[] = [
  { label: 'Среднее время', value: '4,1 с', hint: 'на 0,4 с быстрее прошлой недели' },
  { label: 'Точность', value: '88,5 %', hint: '177 из 200 верно' },
  { label: 'Рекорд серии', value: '34', hint: 'примера подряд' },
  { label: 'Слабая пара', value: '7 × 8', hint: '6,8 с · 65 % верно', tone: 'danger' },
]

export type OperationResult = {
  symbol: string
  label: string
  percent: number
  time: string
  accuracy: string
  tone: ProgressBarTone
}

export const operationResults: OperationResult[] = [
  { symbol: '+', label: 'Сложение', percent: 90, time: '2,9 с', accuracy: '94 %', tone: 'accent' },
  { symbol: '−', label: 'Вычитание', percent: 85, time: '3,8 с', accuracy: '89 %', tone: 'accent' },
  { symbol: '×', label: 'Умножение', percent: 80, time: '4,6 с', accuracy: '84 %', tone: 'accent' },
  { symbol: '÷', label: 'Деление', percent: 74, time: '5,3 с', accuracy: '78 %', tone: 'danger' },
]

export type WeakPair = {
  example: string
  summary: string
}

export const weakPairs: WeakPair[] = [
  { example: '7 × 8', summary: '6,8 с · 65 %' },
  { example: '6 × 9', summary: '5,4 с · 70 %' },
  { example: '8 × 7', summary: '6,1 с · 75 %' },
]
