import test from 'node:test'
import assert from 'node:assert/strict'
import { operations, skillKey, exampleText } from '../src/features/practice/example.ts'
import { mergeServer } from '../src/features/practice/skill-profile.ts'
import {
  catalog, createSeries, emptyProfile, nextTask, recordAnswer, scoreAnswer,
} from '../src/features/practice/task-selection.ts'

const start = 1700000000000
const seeds = [42, 137, 2026, 7919]
const runs = 250
const length = 20
const scenarios = [
  { errors: [], fast: true },
  { errors: [4] },
  { errors: [0, 4], timeout: true },
  { errors: [1, 2, 3, 4] },
]

function generator(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32
}

function initialProfile(name, allowed) {
  const profile = emptyProfile()
  if (name === 'новичок') return profile
  const server = { operations: [], skills: [] }
  for (const operation of allowed) {
    const low = name === 'слабое умножение' && operation === 'multiply'
    server.operations.push({
      operation, attempts: 1000, correct: low ? 450 : name === 'деление' ? 700 : 850,
      average_time_ms: 2000,
    })
    // Сервер возвращает общий навык умножения и деления только один раз.
    if (operation === 'divide' && allowed.includes('multiply')) continue
    for (const [i, { a, b }] of catalog[operation].slice(0, 36).entries()) {
      const weak = (low || operation === 'divide') && i < 12
      server.skills.push({
        operation: operation === 'divide' ? 'multiply' : operation,
        a, b, attempts: 20, correct: weak ? 5 : 18, average_time_ms: 2000,
        last_wrong: weak, last_at: start / 1000 - 86400,
      })
    }
  }
  mergeServer(profile, server, 10000)
  return profile
}

function simulate(initial, allowed, scenario, random, counts) {
  const profile = { skills: new Map(initial.skills), operations: new Map(initial.operations) }
  const series = createSeries(allowed)
  const history = []
  const recent = []
  let weak = 0
  let now = start
  for (let i = 0; i < length; i++) {
    const task = nextTask(series, profile, random, now)
    assert.ok(allowed.includes(task.operation))
    counts[task.operation]++
    const key = skillKey(task)
    const p = profile.skills.get(key)
    if (p && (p.mastery < 0.5 || p.lastScore === 0)) weak++
    assert.ok(!recent.includes(key), `Повтор навыка ${key} на шаге ${i + 1}`)
    recent.push(key)
    if (recent.length > 3) recent.shift()
    history.push(task)

    const correct = !scenario.errors.includes(i)
    const time = scenario.timeout && !correct ? 10000 : scenario.fast ? 2000 : [3000, 6000, 8000][i % 3]
    now += time
    recordAnswer(series, profile, task, scoreAnswer(correct, time, 10000), time, now)
  }
  for (const op of allowed) assert.ok(history.some(t => t.operation === op), op)
  for (const index of scenario.errors) {
    const delay = scenario.timeout && index === 4 ? 6 : 3
    assert.equal(exampleText(history[index + delay + 1]), exampleText(history[index]))
  }
  assert.equal(series.pending.size, 0)
  for (const repeats of series.retries.values()) assert.ok(repeats <= 2)
  return weak
}

for (const name of ['новичок', 'слабое умножение', 'сильный', 'деление']) {
  test(name + ' — 1000 серий по 20 задач', () => {
    const allowed = name === 'деление' ? ['divide'] : operations
    const initial = initialProfile(name, allowed)
    const counts = { add: 0, subtract: 0, multiply: 0, divide: 0 }
    const byScenario = scenarios.map(() => 0)
    const shares = seeds.map((seed, batch) => {
      const random = generator(seed)
      let weak = 0
      for (let i = 0; i < runs; i++) {
        const index = (batch * runs + i) % scenarios.length
        const value = simulate(initial, allowed, scenarios[index], random, counts)
        byScenario[index] += value
        weak += value
      }
      return weak / (runs * length)
    })
    const total = seeds.length * runs * length
    const share = byScenario.reduce((a, b) => a + b, 0) / total
    const scenarioShares = byScenario.map(n => n * scenarios.length / total)
    const percent = value => (value * 100).toFixed(2) + '%'
    console.log(name, counts, 'слабые', percent(share),
      'по начальным значениям', shares.map(percent), 'по сценариям', scenarioShares.map(percent))
    if (name === 'слабое умножение') {
      for (const op of ['add', 'subtract', 'divide']) assert.ok(counts.multiply > counts[op])
    }
    if (name === 'новичок' || name === 'сильный') {
      assert.equal(scenarioShares[0], 0)
      for (const op of allowed) assert.ok(counts[op] >= total * 0.2 && counts[op] <= total * 0.3)
    }
    if (name === 'слабое умножение' || name === 'деление') {
      for (const value of [...shares, ...scenarioShares]) {
        assert.ok(value >= 0.5 && value <= 0.6, `Доля слабых навыков вне допуска: ${value}`)
      }
    }
  })
}

test('длинная серия учитывает изменение профиля и не зацикливается', () => {
  const allowed = ['divide']
  const series = createSeries(allowed)
  const random = generator(37)
  let profile = emptyProfile()
  let weak = 0
  for (let i = 0; i < 500; i++) {
    // После длительной тренировки без ошибок приходит история с сервера.
    if (i === 250) profile = initialProfile('деление', allowed)
    const task = nextTask(series, profile, random, start)
    const key = skillKey(task)
    assert.ok(!series.recent.slice(-3).some(t => t.key === key))
    if (i >= 270 && profile.skills.get(key)?.mastery < 0.5) weak++
    // Медленные правильные ответы сохраняют разделение на слабые и сильные.
    recordAnswer(series, profile, task, 0.5, 8000, start)
  }
  const share = weak / 230
  assert.ok(share >= 0.5 && share <= 0.6, String(share))
})
