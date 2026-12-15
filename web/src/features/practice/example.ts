export type Operation = 'add' | 'subtract' | 'multiply' | 'divide'

export type Example = {
  id: number
  a: number
  b: number
  operation: Operation
  answer: number
}

// Ответ в том виде, в каком его принимает POST /api/series.
export type SeriesAnswer = {
  operation: Operation
  a: number
  b: number
  // null, если время на пример вышло.
  given: number | null
  time_ms: number
}

export type RecentAnswer = {
  id: number
  text: string
  correct: boolean
}

const symbols: Record<Operation, string> = {
  add: '+',
  subtract: '−',
  multiply: '×',
  divide: '÷',
}

export const operations: Operation[] = ['add', 'subtract', 'multiply', 'divide']

export type Skill = { key: string; a: number; b: number }

export function skillKey({ operation, a, b }: Pick<Example, 'operation' | 'a' | 'b'>) {
  if (operation === 'subtract') return `sub:${a}:${b}`
  const x = operation === 'divide' ? a / b : a
  return `${operation === 'add' ? 'add' : 'mul'}:${Math.min(x, b)}:${Math.max(x, b)}`
}

export function buildExample(id: number, operation: Operation, skill: Skill, random: () => number): Example {
  let { a, b } = skill
  if (operation === 'subtract') return { id, operation, a, b, answer: a - b }
  if (random() < 0.5) [a, b] = [b, a]
  if (operation === 'divide') return { id, operation, a: a * b, b, answer: a }
  return { id, operation, a, b, answer: operation === 'add' ? a + b : a * b }
}

export function exampleText(example: Example) {
  return `${example.a} ${symbols[example.operation]} ${example.b}`
}
