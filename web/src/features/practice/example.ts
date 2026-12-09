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

const operations: Operation[] = ['add', 'subtract', 'multiply', 'divide']

const builders: Record<Operation, () => { a: number; b: number; answer: number }> = {
  add: () => {
    const a = randomInt(12, 88)
    const b = randomInt(12, 88)
    return { a, b, answer: a + b }
  },
  subtract: () => {
    const a = randomInt(41, 99)
    const b = randomInt(11, 39)
    return { a, b, answer: a - b }
  },
  multiply: () => {
    const a = randomInt(2, 9)
    const b = randomInt(2, 9)
    return { a, b, answer: a * b }
  },
  divide: () => {
    const b = randomInt(2, 9)
    const answer = randomInt(2, 9)
    return { a: b * answer, b, answer }
  },
}

let nextId = 1

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function build(operation: Operation): Example {
  return { id: nextId++, operation, ...builders[operation]() }
}

export function createExample(previousText?: string): Example {
  const pick = () => build(operations[randomInt(0, operations.length - 1)])
  let example = pick()

  for (let attempt = 0; attempt < 5 && previousText === exampleText(example); attempt++) {
    example = pick()
  }

  return example
}

export function exampleText(example: Example) {
  return `${example.a} ${symbols[example.operation]} ${example.b}`
}
