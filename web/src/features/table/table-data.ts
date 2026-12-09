// Статистика по одной паре множителей: строка a, столбец b (7 × 8 и 8 × 7 разные пары).
// Такой же формат вернёт GET /api/stats (SD-23), компоненты менять не придётся.
export type PairStat = {
  a: number
  b: number
  attempts: number
  correct: number
  // Среднее время ответа в миллисекундах.
  avgMs: number
  // Самый частый неверный ответ, если ошибки были.
  topWrong?: number
}

export const TABLE_SIZE = 10

// Детерминированный шум 0..1: без Math.random, чтобы данные не менялись между рендерами.
function noise(a: number, b: number, salt: number): number {
  let h = Math.imul(a * 31 + b * 17 + salt * 13 + 7, 2654435761)
  h ^= h >>> 15
  h = Math.imul(h, 2246822519)
  h ^= h >>> 13
  return (h >>> 0) / 4294967295
}

// Пары, которые ещё не решали.
const unsolved = new Set(['1-9', '9-1', '10-6', '4-10'])

// Подгонка под макет: самые медленные пары.
const overrides: Record<string, PairStat> = {
  '7-8': { a: 7, b: 8, attempts: 20, correct: 13, avgMs: 6800, topWrong: 54 },
  '8-7': { a: 8, b: 7, attempts: 16, correct: 12, avgMs: 6100, topWrong: 54 },
  '6-9': { a: 6, b: 9, attempts: 14, correct: 10, avgMs: 5400, topWrong: 56 },
}

function buildPair(a: number, b: number): PairStat | null {
  const key = `${a}-${b}`
  if (unsolved.has(key)) return null
  if (overrides[key]) return overrides[key]

  const easy = a === 1 || b === 1 || a === 10 || b === 10
  let seconds = easy ? 1.2 + noise(a, b, 1) * 0.4 : 1.6 + a * b * 0.045 + (noise(a, b, 1) - 0.5) * 0.6
  // Шестёрки, семёрки, восьмёрки и девятки даются тяжелее.
  if (!easy && a >= 6 && b >= 6) seconds += 0.7
  const avgMs = Math.round(Math.min(seconds, 5.9) * 100) * 10

  const attempts = 8 + Math.floor(noise(a, b, 2) * 23)
  const accuracy = avgMs <= 3000 ? 0.97 : 0.97 - (avgMs - 3000) * 0.0000842
  const share = Math.min(1, Math.max(0.4, accuracy + (noise(a, b, 3) - 0.5) * 0.06))
  const correct = Math.round(attempts * share)

  const product = a * b
  const wrongs = [product - a, product + b, product - b]
  const topWrong = attempts - correct >= 2 ? wrongs[Math.floor(noise(a, b, 4) * wrongs.length)] : undefined

  return { a, b, attempts, correct, avgMs, topWrong }
}

function buildDemoStats(): PairStat[] {
  const result: PairStat[] = []
  for (let a = 1; a <= TABLE_SIZE; a++) {
    for (let b = 1; b <= TABLE_SIZE; b++) {
      const pair = buildPair(a, b)
      if (pair) result.push(pair)
    }
  }
  return result
}

// Пары без попыток в список не попадают.
export const demoPairStats: PairStat[] = buildDemoStats()
