import { skillKey } from './example.ts'
import type { Example, Operation } from './example.ts'

export type Pair = { a: number; b: number }

const MIN = 1
const MAX = 10

// Разбирает параметр pair вида "7x8". Возвращает null, если формат другой
// или множитель выходит за таблицу 10×10.
export function parsePair(value: string | null | undefined): Pair | null {
  const match = /^(\d{1,2})x(\d{1,2})$/.exec(value ?? '')
  if (!match) return null
  const a = Number(match[1])
  const b = Number(match[2])
  return [a, b].every((n) => n >= MIN && n <= MAX) ? { a, b } : null
}

export function pairHref({ a, b }: Pair) {
  return `/practice?pair=${a}x${b}`
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// Ближайшие клетки таблицы без перестановок: 7 × 8 и 8 × 7 считаются одной.
function neighbours({ a, b }: Pair, count: number): Pair[] {
  const seen = new Set([skillKey({ operation: 'multiply', a, b })])
  const result: Pair[] = []
  for (let step = 1; step < MAX; step++) {
    for (const pair of [
      { a, b: b - step },
      { a, b: b + step },
      { a: a - step, b },
      { a: a + step, b },
    ]) {
      if (Math.min(pair.a, pair.b) < MIN || Math.max(pair.a, pair.b) > MAX) continue
      const key = skillKey({ operation: 'multiply', ...pair })
      if (seen.has(key)) continue
      seen.add(key)
      result.push(pair)
      if (result.length === count) return result
    }
  }
  return result
}

// Серия из 10 примеров вида П х х П х х П х х П, где П это сама пара.
export function createPairSeries({ a, b }: Pair, random: () => number): Example[] {
  const example = (operation: Operation, x: number, y: number): Omit<Example, 'id'> =>
    operation === 'divide'
      ? { operation, a: x * y, b: y, answer: x }
      : { operation, a: x, b: y, answer: x * y }

  const target = example('multiply', a, b)
  const sameFact = [example('divide', a, b)]
  if (a !== b) sameFact.push(example('multiply', b, a))

  const near = shuffle(neighbours({ a, b }, 6 - sameFact.length), random)
    .map((pair) => example('multiply', pair.a, pair.b))
  // 8 × 7 и 56 ÷ 8 подсказывают ответ. Ставим их сразу после пары, чтобы
  // перед следующим повтором всегда был другой пример.
  const before = near.splice(0, 3)
  const after = shuffle([...sameFact, ...near], random)

  return [
    target,
    ...before.flatMap((item, index) => [after[index], item, target]),
  ].map((item, index) => ({ ...item, id: index + 1 }))
}
