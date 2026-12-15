import test from 'node:test'
import assert from 'node:assert/strict'
import { buildExample, operations, skillKey, exampleText } from '../src/features/practice/example.ts'
import {
  catalog, createSeries, emptyProfile, nextTask, recordAnswer, createReview,
  scoreAnswer, skillWeight, updateProfile, weakKeys,
} from '../src/features/practice/task-selection.ts'
import { mergeServer } from '../src/features/practice/skill-profile.ts'

const now = 1700000000000

function generator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

function progress(mastery) {
  return { mastery, attempts: 10, correct: Math.round(mastery * 10), lastScore: 1,
    lastSeenAt: now, lastWrongAt: null, avgTimeMs: 1200 }
}

test('формы навыков, баллы, освоенность и веса', () => {
  for (const op of operations) {
    const skill = catalog[op][1]
    for (const r of [0, 0.9]) {
      const example = buildExample(1, op, skill, () => r)
      assert.equal(skillKey(example), skill.key)
      if (op === 'divide') assert.equal(example.b * example.answer, example.a)
    }
  }
  assert.equal(skillKey({operation:'divide',a:56,b:7}), 'mul:7:8')
  assert.equal(skillKey({operation:'add',a:45,b:27}), 'add:27:45')
  assert.equal(skillKey({operation:'subtract',a:72,b:38}), 'sub:72:38')
  assert.deepEqual([2000,2001,3500,3501].map(t => scoreAnswer(true,t,5000)), [1,0.8,0.8,0.5])
  assert.equal(scoreAnswer(false,1,10000), 0)
  const profile = emptyProfile()
  const task = nextTask(createSeries([]), profile, generator(1), now)
  updateProfile(profile, task, 0, 10000, now)
  const skill = profile.skills.get(skillKey(task))
  assert.equal(skill.mastery, 0.375)
  assert.equal(skillWeight(skill, 0.5, now), 0.05 + 2 * (1 - 0.46875) ** 2 + 0.25 + 1.5)
  updateProfile(profile, task, 1, 2000, now)
  assert.equal(profile.skills.get(skillKey(task)).mastery, 0.53125)
})

test('ошибка возвращается через три и шесть других задач', () => {
  const series = createSeries(['multiply','divide'])
  const profile = emptyProfile()
  const random = generator(12)
  let first
  for (let i = 0; i < 20; i++) {
    const task = nextTask(series, profile, random, now)
    first ??= task
    const repeat = [0,4,11].includes(i)
    if (repeat) assert.equal(exampleText(task), exampleText(first))
    else if (i < 11) assert.notEqual(skillKey(task), skillKey(first))
    recordAnswer(series, profile, task, repeat ? 0 : 1, 1000, now)
  }
  assert.equal(series.retries.get(skillKey(first)), 2)
  assert.equal(series.pending.size, 0)
})

test('разбор ограничен выбранными операциями и слабыми навыками', () => {
  const profile = emptyProfile()
  assert.equal(createReview(profile, operations).targets.size, 0)
  for (const {key} of catalog.multiply.slice(0,8)) profile.skills.set(key, progress(0.3))
  assert.equal(weakKeys(profile, ['add']).size, 0)
  const review = createReview(profile, operations)
  const { keys } = review
  assert.equal(keys.size, 8)
  const series = createSeries(['divide'], review)
  const random = generator(82)
  for (let i = 0; i < 100; i++) {
    const task = nextTask(series, profile, random, now)
    assert.ok(keys.has(skillKey(task)))
    assert.equal(task.operation, 'divide')
    recordAnswer(series, profile, task, 1, 500, now)
  }
})

test('объединение с историей сохраняет число попыток и более свежую ошибку', () => {
  const profile = emptyProfile()
  profile.skills.set('add:12:12', progress(0.9))
  mergeServer(profile, { operations:[], skills:[{operation:'add',a:12,b:12,attempts:5,
    correct:4,average_time_ms:1000,last_at:now/1000+1,last_wrong:true}] }, 10000)
  assert.equal(profile.skills.get('add:12:12').attempts, 10)
  assert.equal(weakKeys(profile, ['add']).size, 1)
})

test('на 1000 задачах слабый навык встречается чаще сильного', () => {
  const profile = emptyProfile()
  const series = createSeries(['multiply'])
  const random = generator(932)
  profile.skills.set('mul:7:8', progress(0.2))
  profile.skills.set('mul:3:4', progress(0.9))
  const counts = new Map()
  for (let i = 0; i < 1000; i++) {
    const task = nextTask(series, profile, random, now)
    const key = skillKey(task)
    counts.set(key, (counts.get(key) ?? 0) + 1)
    recordAnswer(series, profile, task, key === 'mul:7:8' ? 0 : 1, 2000, now)
  }
  assert.ok(counts.get('mul:7:8') > counts.get('mul:3:4'))
})

test('короткий разбор использует запасной навык только при блокировке всего набора', () => {
  const profile = emptyProfile()
  profile.skills.set('mul:7:8', progress(0.2))
  const review = createReview(profile, operations)
  const { keys } = review
  assert.equal(keys.size, 5)
  const series = createSeries(operations, review)
  const random = generator(9)
  const recent = []
  for (let i = 0; i < 50; i++) {
    const scheduled = new Map(series.pending)
    const blocked = new Set([...recent.slice(-3), ...scheduled.keys()])
    const task = nextTask(series, profile, random, now)
    const key = skillKey(task)
    if (!keys.has(key)) {
      if (scheduled.has(key)) assert.ok(scheduled.get(key).due <= i)
      else assert.ok([...keys].every(k => blocked.has(k)))
      assert.ok(['multiply', 'divide'].includes(task.operation))
    }
    if (i === 0) assert.equal(key, 'mul:7:8')
    assert.ok(!recent.slice(-3).includes(key))
    recent.push(key)
    recordAnswer(series, profile, task, 0, 10000, now)
  }
  for (const count of series.retries.values()) assert.ok(count <= 2)
})

test('разогрев выбирает знакомые навыки, а разбор учитывает последнюю ошибку', () => {
  const profile = emptyProfile()
  const series = createSeries(['subtract'])
  const random = generator(10)
  const known = catalog.subtract.slice(0, 3)
  for (const skill of known) profile.skills.set(skill.key, progress(0.8))
  for (let i = 0; i < 3; i++) {
    const task = nextTask(series, profile, random, now)
    assert.ok(known.some(skill => skill.key === skillKey(task)))
    recordAnswer(series, profile, task, 1, 1200, now)
  }
  assert.equal(weakKeys(profile, operations).size, 0)
  const [skill] = known
  updateProfile(profile, buildExample(1, 'subtract', skill, random), 0, 5000, now)
  assert.deepEqual([...weakKeys(profile, operations)], [skill.key])
})

test('при совпадении сроков первый повтор сохраняет интервал в три задачи', () => {
  const series = createSeries(['multiply'])
  const profile = emptyProfile()
  const random = generator(33)
  const tasks = []
  for (let i = 0; i < 20; i++) {
    const task = nextTask(series, profile, random, now)
    tasks.push(exampleText(task))
    const error = [0, 4, 7].includes(i)
    recordAnswer(series, profile, task, error ? 0 : 1, 1200, now)
  }
  assert.equal(tasks[4], tasks[0])
  assert.equal(tasks[11], tasks[7])
  assert.equal(tasks[12], tasks[0])
  assert.equal(series.pending.size, 0)
})

test('после двух ошибок с тремя жизнями следующий свободный шаг облегчён', () => {
  const profile = emptyProfile()
  const series = createSeries(['multiply'])
  const random = () => 0
  for (let i = 0; i < 3; i++) {
    const task = nextTask(series, profile, random, now)
    recordAnswer(series, profile, task, i === 0 ? 1 : 0, 1000, now)
  }
  profile.skills.set('mul:8:9', progress(0.9))
  profile.skills.set('mul:7:8', progress(0.2))
  const task = nextTask(series, profile, random, now)
  assert.equal(skillKey(task), 'mul:8:9')
})

test('при пяти навыках второй повтор ждёт шесть задач даже при двух ошибках подряд', () => {
  const profile = emptyProfile()
  for (let b = 2; b <= 6; b++) profile.skills.set('mul:2:' + b, progress(0.2))
  const allowed = ['multiply']
  const series = createSeries(allowed, createReview(profile, allowed))
  const tasks = []
  for (let i = 0; i < 13; i++) {
    const task = nextTask(series, profile, () => 0, now)
    assert.equal(task.operation, 'multiply')
    tasks.push(exampleText(task))
    recordAnswer(series, profile, task, [0, 1, 4, 5].includes(i) ? 0 : 1, 1000, now)
  }
  assert.deepEqual(tasks.map((t, i) => t === tasks[0] ? i : -1).filter(i => i >= 0), [0, 4, 11])
  assert.deepEqual(tasks.map((t, i) => t === tasks[1] ? i : -1).filter(i => i >= 0), [1, 5, 12])
})
