import assert from 'node:assert/strict'
import test from 'node:test'
import { createCache } from '../src/features/practice/profile-sync.ts'
import { storageKey } from '../src/features/practice/skill-profile.ts'
import { updateProfile, weakKeys } from '../src/features/practice/task-selection.ts'

const user = { status: 'user', user: { id: 42 } }
const active = () => true
const now = 1700000000000
const example = { operation: 'multiply', a: 7, b: 8 }
const metrics = { operation: 'multiply', attempts: 4, correct: 2, average_time_ms: 2500 }
const history = {
  user_id: user.user.id,
  operations: [metrics],
  skills: [{ ...metrics, a: 7, b: 8, last_at: now / 1000, last_wrong: true }],
}

function answer(cache, score, time) {
  const args = [example, score, 1000, time]
  updateProfile(cache.profile, ...args)
  cache.save(...args)
}

function browser(t, fetch) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  return { data, requests: t.mock.method(globalThis, 'fetch', fetch) }
}

test('первый ответ до загрузки и следующий во время запроса учитываются ровно один раз', async t => {
  const started = Promise.withResolvers()
  const pending = Promise.withResolvers()
  const { requests, data } = browser(t, () => {
    started.resolve()
    return pending.promise
  })
  const cache = createCache()
  answer(cache, 0, now + 1000)
  const loading = cache.load(user, active)
  assert.equal(cache.load(user, active), loading)
  await started.promise
  assert.equal(cache.profile.skills.get('mul:7:8').attempts, 1)
  answer(cache, 1, now + 2000)
  pending.resolve(Response.json(history))
  await loading
  assert.ok(cache.ready)
  const skill = cache.profile.skills.get('mul:7:8')
  assert.equal(skill.attempts, 6)
  assert.equal(skill.correct, 3)
  assert.equal(skill.lastSeenAt, now + 2000)
  assert.equal(skill.lastWrongAt, now + 1000)
  assert.equal(cache.profile.operations.get('multiply').attempts, 6)
  await cache.load(user, active)
  assert.equal(requests.mock.callCount(), 1)
  assert.equal(requests.mock.calls[0].arguments[0], '/api/training/profile')
  assert.doesNotMatch([...data.values()][0], /user_id/)
})

test('гость обходится без сети, неизвестная сессия не меняет его историю', async t => {
  const { data, requests } = browser(t, () => Response.json(history))
  const guest = createCache()
  await guest.load({ status: 'guest' }, active)
  answer(guest, 0, now)
  const before = data.get(storageKey)
  assert.ok(before)
  const unknown = createCache()
  await unknown.load({ status: 'error', code: 'network_error' }, active)
  assert.equal(unknown.profile.skills.size, 0)
  answer(unknown, 1, now)
  assert.equal(data.get(storageKey), before)
  assert.equal(requests.mock.callCount(), 0)
})

for (const [reason, failure] of [
  ['401', () => Response.json({ error: 'authentication_required' }, { status: 401 })],
  ['обрыв сети', () => Promise.reject(new Error('нет сети'))],
  ['смена аккаунта в другой вкладке', () => Response.json({ ...history, user_id: 77 })],
]) {
  test(reason + ' сохраняет локальные оценки', async t => {
    const { requests } = browser(t, () => Response.json(history))
    const original = createCache()
    await original.load(user, active)
    assert.equal(weakKeys(original.profile, ['divide']).size, 1)
    answer(original, 1, now + 1000)
    requests.mock.mockImplementation(failure)
    const next = createCache()
    await next.load(user, active)
    assert.ok(next.ready)
    assert.deepEqual(next.profile, original.profile)
    assert.equal(requests.mock.callCount(), 2)
    const other = createCache()
    await other.load({ status: 'user', user: { id: 99 } }, active)
    assert.equal(other.profile.skills.size, 0)
  })
}

test('запоздалый ответ после выхода не перезаписывает кэш нового входа', async t => {
  const started = Promise.withResolvers()
  const pending = Promise.withResolvers()
  const { requests, data } = browser(t, () => {
    started.resolve()
    return pending.promise
  })
  let current = true
  const old = createCache()
  const loading = old.load(user, () => current)
  await started.promise
  current = false
  requests.mock.mockImplementation(() => Response.json({ user_id: 42, operations: [], skills: [] }))
  const fresh = createCache()
  await fresh.load(user, active)
  answer(fresh, 1, now + 1000)
  const before = new Map(data)
  pending.resolve(Response.json(history))
  await loading
  assert.deepEqual(data, before)
  assert.equal(old.profile.skills.size, 0)
})

test('зависший запрос завершается через 10 секунд без потери первого ответа', async t => {
  const started = Promise.withResolvers()
  browser(t, (_, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason))
    started.resolve()
  }))
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const cache = createCache()
  const loading = cache.load(user, active)
  await started.promise
  answer(cache, 0, now)
  t.mock.timers.tick(10000)
  await loading
  assert.ok(cache.ready)
  assert.equal(cache.profile.skills.get('mul:7:8').attempts, 1)
})

test('сохранённая до загрузки профиля ошибка не засчитывается дважды', async t => {
  const once = { ...metrics, attempts: 1, correct: 0, average_time_ms: 1000 }
  browser(t, () => Response.json({
    user_id: 42, operations: [once],
    skills: [{ ...once, a: 7, b: 8, last_at: now / 1000, last_wrong: true }],
  }))
  const cache = createCache()
  answer(cache, 0, now)
  await cache.saveSeries(1, async () => ({ id: 1 }))
  await cache.load(user, active)
  assert.equal(cache.profile.operations.get('multiply').attempts, 1)
  const skill = cache.profile.skills.get('mul:7:8')
  assert.equal(skill.attempts, 1)
  assert.equal(skill.mastery, 0.375)
})

test('при пересечении запросов профиль обновляется после записи с учётом следующей серии', async t => {
  const started = Promise.withResolvers()
  const first = Promise.withResolvers()
  const { requests } = browser(t, () => {
    started.resolve()
    return first.promise
  })
  const cache = createCache()
  const loading = cache.load(user, active)
  await started.promise
  answer(cache, 0, now)
  const post = Promise.withResolvers()
  const saving = cache.saveSeries(1, () => post.promise)
  first.resolve(Response.json(history))
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(requests.mock.callCount(), 1)
  requests.mock.mockImplementation(() => Response.json(history))
  post.resolve({ id: 1 })
  answer(cache, 1, now + 1000)
  await Promise.all([loading, saving])
  assert.equal(requests.mock.callCount(), 2)
  const skill = cache.profile.skills.get('mul:7:8')
  assert.equal(skill.attempts, 5)
  assert.equal(skill.correct, 3)
  assert.equal(cache.profile.operations.get('multiply').attempts, 5)
})

test('после обрыва сети загрузка повторяется и сохраняет неотправленные ответы', async t => {
  const { requests } = browser(t, () => Promise.reject(new Error('нет сети')))
  const cache = createCache()
  await cache.load(user, active)
  assert.ok(cache.ready)
  answer(cache, 1, now + 1000)
  await assert.rejects(cache.saveSeries(1, async () => { throw new Error('нет сети') }))
  requests.mock.mockImplementation(() => Response.json(history))
  await Promise.all([cache.load(user, active), cache.load(user, active)])
  await cache.load(user, active)
  assert.equal(requests.mock.callCount(), 2)
  assert.equal(cache.profile.skills.get('mul:7:8').attempts, 5)
  assert.equal(cache.profile.operations.get('multiply').attempts, 5)
})

test('подтверждение новой серии не затрагивает ответы предыдущей неотправленной серии', async t => {
  const { requests } = browser(t, () => Promise.reject(new Error('нет сети')))
  const cache = createCache()
  await cache.load(user, active)
  answer(cache, 1, now + 1000)
  await assert.rejects(cache.saveSeries(1, async () => { throw new Error('нет сети') }))
  answer(cache, 0, now + 2000)
  await cache.saveSeries(1, async () => ({ id: 2 }))
  requests.mock.mockImplementation(() => Response.json(history))
  await cache.load(user, active)
  assert.equal(cache.profile.skills.get('mul:7:8').attempts, 5)
  assert.equal(cache.profile.operations.get('multiply').attempts, 5)
})
