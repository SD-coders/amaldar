import assert from 'node:assert/strict'
import test from 'node:test'
import { operations, skillKey } from '../src/features/practice/example.ts'
import { practiceHref, parseOperations } from '../src/features/practice/operations.ts'
import {
  createReview, createSeries, emptyProfile, nextTask, recordAnswer, updateProfile, weakKeys,
} from '../src/features/practice/task-selection.ts'

const now = 1700000000000
const random = () => 0.99

test('адрес разбора сохраняет выбранные операции', () => {
  assert.equal(practiceHref(operations), '/practice')
  assert.equal(practiceHref(operations, 'review'), '/practice?mode=review')
  const selected = ['subtract', 'divide']
  const url = new URL(practiceHref(selected, 'review'), 'https://amaldar.test')
  assert.equal(url.searchParams.get('mode'), 'review')
  assert.deepEqual(parseOperations(url.searchParams.get('ops')), selected)
})

test('счётчик объединяет формы одного навыка и исключает дополнительные задания', () => {
  const profile = emptyProfile()
  updateProfile(profile, { operation: 'multiply', a: 7, b: 8 }, 0, 5000, now)
  updateProfile(profile, { operation: 'divide', a: 56, b: 8 }, 0, 5000, now)
  assert.equal(weakKeys(profile, operations).size, 1)
  assert.equal(weakKeys(profile, ['subtract']).size, 0)
  const review = createReview(profile, ['divide'])
  assert.equal(review.targets.size, 1)
  assert.equal(review.keys.size, 5)
  const task = nextTask(createSeries(['divide'], review), profile, random, now)
  assert.equal(task.operation, 'divide')
  assert.equal(skillKey(task), 'mul:7:8')
})

test('следующая серия пересчитывает ошибки, текущая сохраняет набор до конца', () => {
  const profile = emptyProfile()
  const allowed = ['add']
  updateProfile(profile, { operation: 'add', a: 27, b: 45 }, 0, 5000, now)
  const review = createReview(profile, allowed)
  const series = createSeries(allowed, review)
  const task = nextTask(series, profile, random, now)
  assert.equal(skillKey(task), 'add:27:45')
  recordAnswer(series, profile, task, 1, 1000, now + 1000)
  assert.equal(review.targets.size, 1)
  assert.equal(createReview(profile, allowed).keys.size, 0)
  assert.equal(weakKeys(profile, allowed).size, 0)
})

test('дополнительные задачи заполняют только интервалы между исходными ошибками', () => {
  const profile = emptyProfile()
  for (const operation of ['add', 'subtract', 'multiply']) {
    const [a, b] = operation === 'multiply' ? [7, 8] : [51, 22]
    updateProfile(profile, { operation, a, b }, 0, 5000, now)
  }
  const review = createReview(profile, operations)
  const series = createSeries(operations, review)
  let targets = 0
  for (let i = 0; i < 20; i++) {
    const task = nextTask(series, profile, random, now)
    if (review.targets.has(skillKey(task))) targets++
    recordAnswer(series, profile, task, 1, 1000, now + i)
  }
  assert.equal(targets, 15)
})
