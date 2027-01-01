import assert from 'node:assert/strict'
import test from 'node:test'
import { exampleText, skillKey } from '../src/features/practice/example.ts'
import { createPairSeries, pairHref, parsePair } from '../src/features/practice/pair-series.ts'

test('адрес тренировки возвращает ту же пару', () => {
  const url = new URL(pairHref({ a: 7, b: 8 }), 'https://amaldar.test')
  assert.equal(url.pathname, '/practice')
  assert.deepEqual(parsePair(url.searchParams.get('pair')), { a: 7, b: 8 })
  assert.deepEqual(parsePair('10x1'), { a: 10, b: 1 })
})

test('неверная пара не принимается', () => {
  for (const value of [undefined, null, '', '7', '7x', 'x8', '0x5', '11x2', '7x8x9', '-7x8', '7.5x8', ' 7x8', '7×8']) {
    assert.equal(parsePair(value), null, String(value))
  }
})

test('для каждой клетки таблицы серия повторяет пару четыре раза через два примера', () => {
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      for (const random of [() => 0, () => 0.5, () => 0.999, Math.random]) {
        const label = `${a}x${b}`
        const series = createPairSeries({ a, b }, random)
        const key = skillKey({ operation: 'multiply', a, b })
        const target = `${a} × ${b}`
        assert.deepEqual(series.map(item => item.id), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], label)
        const positions = series.flatMap((item, i) => exampleText(item) === target ? [i] : [])
        assert.deepEqual(positions, [0, 3, 6, 9], label)
        for (const i of [2, 5, 8]) assert.notEqual(skillKey(series[i]), key, `${label}: подсказка перед парой`)

        const others = series.filter((_, i) => !positions.includes(i)).map(exampleText)
        assert.equal(new Set(others).size, 6, label)
        assert.ok(others.includes(`${a * b} ÷ ${b}`), label)
        for (const item of series) {
          const expected = item.operation === 'divide' ? item.a / item.b : item.a * item.b
          assert.equal(item.answer, expected, label)
          assert.ok(item.operation === 'divide' || Math.max(item.a, item.b) <= 10, label)
        }
      }
    }
  }
})

test('вокруг 7 × 8 стоят ближайшие клетки таблицы', () => {
  const texts = createPairSeries({ a: 7, b: 8 }, Math.random).map(exampleText)
  assert.deepEqual(new Set(texts), new Set(['7 × 8', '8 × 7', '56 ÷ 8', '7 × 7', '7 × 9', '6 × 8', '8 × 8']))
})
