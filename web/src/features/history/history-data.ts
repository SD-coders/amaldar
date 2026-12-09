export type SeriesOperation = 'add' | 'sub' | 'mul' | 'div' | 'mixed' | 'retry'

// Форма совпадает с будущим ответом GET /api/series (SD-22):
// компоненты читают только эти поля.
export type Series = {
  id: string
  // Время начала серии в ISO 8601.
  startedAt: string
  operation: SeriesOperation
  name: string
  examples: number
  correct: number
  averageTimeMs: number
}

// Ошибка в одном примере. Сервер отдаст такие записи вместе с сериями.
export type MistakeRecord = {
  example: string
  at: string
}

export type HistoryData = {
  series: Series[]
  mistakes: MistakeRecord[]
}

const operationNames: Record<Exclude<SeriesOperation, 'mul'>, string[]> = {
  add: ['Сложение'],
  sub: ['Вычитание'],
  div: ['Деление'],
  mixed: ['Смешанная серия'],
  retry: ['Отработка ошибок'],
}

const mistakePool = ['7 × 8', '54 ÷ 6', '9 × 6', '8 × 4', '7 × 8', '6 × 7', '9 × 6', '72 ÷ 8', '7 × 8', '12 − 5']

// Детерминированный генератор, чтобы демо-данные не прыгали между перезагрузками.
function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)]
}

// Демо-история за 60 дней, привязанная к текущей дате: «Сегодня» и «Вчера» настоящие.
export function buildDemoHistory(now: Date = new Date()): HistoryData {
  const random = createRandom(26)
  const series: Series[] = []
  const mistakes: MistakeRecord[] = []
  const nowMinutes = now.getHours() * 60 + now.getMinutes()
  const operations: SeriesOperation[] = ['add', 'sub', 'mul', 'div', 'mixed', 'mixed', 'retry']

  for (let day = 0; day < 60; day += 1) {
    let count = random() < 0.55 ? 1 + Math.floor(random() * 3) : 0
    if (day === 0) count = 3
    if (day === 1) count = 2
    if (day === 2) count = 0

    const bound = day === 0 ? Math.max(nowMinutes - 1, 1) : 1439
    const minutes = new Set<number>()
    while (minutes.size < count) minutes.add(1 + Math.floor(random() * bound))

    for (const minute of minutes) {
      const operation = pick(operations, random)
      const examples = operation === 'retry' ? 10 + Math.floor(random() * 6) : 20
      const wrong = random() < 0.3 ? 0 : 1 + Math.floor(random() * 4)
      const name =
        operation === 'mul'
          ? random() < 0.4
            ? `Таблица ${2 + Math.floor(random() * 8)} × ${2 + Math.floor(random() * 8)}`
            : 'Умножение'
          : pick(operationNames[operation], random)
      const startedAt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day, 0, minute)

      series.push({
        id: `demo-${day}-${minute}`,
        startedAt: startedAt.toISOString(),
        operation,
        name,
        examples,
        correct: Math.min(examples, examples - wrong),
        averageTimeMs: 2800 + Math.floor(random() * 2800),
      })

      for (let index = 0; index < wrong; index += 1) {
        mistakes.push({ example: pick(mistakePool, random), at: startedAt.toISOString() })
      }
    }
  }

  series.sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  return { series, mistakes }
}

export const demoHistory = buildDemoHistory()
