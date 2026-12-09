import type { Stat } from '../home/stat-card'

// Демо-данные до появления GET /api/stats (SD-16).
export const profileStats: Stat[] = [
  { label: 'Всего решено', value: '1 240', hint: 'за 62 серии' },
  { label: 'Рекорд серии', value: '34', hint: 'примера подряд' },
  { label: 'Среднее время', value: '4,1 с', hint: 'по всем операциям' },
  { label: 'Точность', value: '88,5 %', hint: 'за последние 200' },
]
