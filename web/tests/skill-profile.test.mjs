import assert from 'node:assert/strict'
import test from 'node:test'
import { readProfile, saveProfile, storageKey } from '../src/features/practice/skill-profile.ts'
import { catalog, emptyProfile, updateProfile } from '../src/features/practice/task-selection.ts'

const now = 1700000000000
const skill = {
  attempts: 2, correct: 1, mastery: 0.375, lastScore: 0,
  lastSeenAt: now, lastWrongAt: now, avgTimeMs: 4500,
}

function storage(t) {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const records = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => records.get(key) ?? null,
      setItem: (key, value) => records.set(key, value),
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else delete globalThis.localStorage
  })
  return records
}

test('после перезагрузки восстанавливаются ответы, оценки и время отдельно для каждого профиля', t => {
  const records = storage(t)
  records.set('amaldar.settings', 'настройки')
  records.set('amaldar.operations', 'multiply,divide')
  const guest = emptyProfile()
  updateProfile(guest, { operation: 'multiply', a: 7, b: 8 }, 0, 10000, now)
  updateProfile(guest, { operation: 'divide', a: 56, b: 7 }, 0.8, 4500, now + 5000)
  const user = emptyProfile()
  updateProfile(user, { operation: 'add', a: 27, b: 45 }, 1, 1000, now)
  saveProfile(storageKey, guest)
  saveProfile(storageKey + '.test', user)
  assert.deepEqual(readProfile('amaldar.skills'), guest)
  assert.deepEqual(readProfile('amaldar.skills.test'), user)
  assert.equal(records.get('amaldar.settings'), 'настройки')
  assert.equal(records.get('amaldar.operations'), 'multiply,divide')
})

test('повреждённые записи пропускаются по отдельности, лишние поля не сохраняются', t => {
  const records = storage(t)
  const invalid = [
    { attempts: 0 }, { correct: 3 }, { correct: 0.5 }, { mastery: 1.1 },
    { lastScore: 0.7 }, { lastSeenAt: 'вчера' }, { lastWrongAt: now + 1 }, { avgTimeMs: -1 },
  ]
  records.set(storageKey, JSON.stringify({
    version: 1,
    skills: [
      null, 1, ['mul:1:2', skill], ['mul:7:8', { ...skill, email: 'test@example.com' }],
      ...invalid.map((patch, i) => [catalog.add[i].key, { ...skill, ...patch }]),
    ],
    operations: [null, ['add', null], ['divide', { attempts: 3, mastery: 0.5, userId: 2 }]],
  }))
  const profile = readProfile(storageKey)
  assert.deepEqual([...profile.skills], [['mul:7:8', skill]])
  assert.deepEqual([...profile.operations], [['divide', { attempts: 3, mastery: 0.5 }]])
  profile.skills.get('mul:7:8').email = 'test@example.com'
  profile.operations.get('divide').userId = 2
  saveProfile(storageKey, profile)
  assert.doesNotMatch(records.get(storageKey), /email|userId|example.com/)
})

test('лимит сохраняет новые навыки и при равной давности отдаёт приоритет слабым', t => {
  const records = storage(t)
  const profile = emptyProfile()
  const [old, strong, weak, ...recent] = catalog.add.slice(0, 302)
  profile.skills.set(old.key, { ...skill, lastSeenAt: now - 1, lastWrongAt: null })
  profile.skills.set(strong.key, { ...skill, mastery: 0.95 })
  profile.skills.set(weak.key, skill)
  for (const item of recent) profile.skills.set(item.key, { ...skill, lastSeenAt: now + 1 })
  saveProfile(storageKey, profile)
  assert.equal(JSON.parse(records.get(storageKey)).skills.length, 300)
  const saved = readProfile(storageKey)
  assert.equal(saved.skills.size, 300)
  assert.ok(saved.skills.has(weak.key))
  assert.ok(!saved.skills.has(old.key))
  assert.ok(!saved.skills.has(strong.key))
  assert.equal(profile.skills.size, 302)
})

test('неизвестная версия, повреждённый JSON и запрет доступа не мешают тренировке', t => {
  const records = storage(t)
  for (const value of ['{', 'null', JSON.stringify({ version: 2, skills: [['mul:7:8', skill]] })]) {
    records.set(storageKey, value)
    assert.deepEqual(readProfile(storageKey), emptyProfile())
  }
  Object.defineProperty(globalThis, 'localStorage', {
    get() { throw new Error('Доступ запрещён') },
  })
  const profile = readProfile(storageKey)
  updateProfile(profile, { operation: 'multiply', a: 7, b: 8 }, 1, 1000, now)
  saveProfile(storageKey, profile)
  assert.equal(profile.skills.get('mul:7:8').attempts, 1)
})
