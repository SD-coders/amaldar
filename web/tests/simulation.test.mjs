import test from 'node:test'
import assert from 'node:assert/strict'
import { operations, skillKey, exampleText } from '../src/features/practice/example.ts'
import { catalog, createSeries, emptyProfile, nextTask, recordAnswer } from '../src/features/practice/task-selection.ts'

const now = 1700000000000

for (const name of ['новичок','слабое умножение','сильный','деление']) {
  test(name + ' — 1000 серий по 20 задач', () => {
    let seed = 42
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32
    const allowed = name === 'деление' ? ['divide'] : operations
    const counts = {add:0, subtract:0, multiply:0, divide:0}
    let weak = 0
    for (let run = 0; run < 1000; run++) {
      const profile = emptyProfile()
      if (name !== 'новичок') {
        for (const op of allowed) {
          const mastery = name === 'слабое умножение' && op === 'multiply' ? 0.45 : 0.85
          profile.operations.set(op, {attempts:100, mastery})
          for (const [i, s] of catalog[op].slice(0,36).entries()) {
            const low = name !== 'сильный' && i < 12
            profile.skills.set(s.key, {attempts:10,correct:low?3:9,mastery:low?0.25:0.9,
              lastScore:1,lastSeenAt:now,lastWrongAt:null,avgTimeMs:2000})
          }
        }
      }
      const series = createSeries(allowed)
      const history = []
      for (let i = 0; i < 20; i++) {
        const task = nextTask(series, profile, random, now)
        assert.ok(allowed.includes(task.operation))
        counts[task.operation]++
        const key = skillKey(task)
        const p = profile.skills.get(key)
        if (p && (p.mastery < 0.5 || !p.lastScore)) weak++
        assert.ok(!history.slice(-3).some(t => exampleText(t) === exampleText(task)))
        if (i) assert.notEqual(skillKey(history.at(-1)),key)
        if (i === 8) assert.equal(exampleText(task),exampleText(history[4]))
        history.push(task)
        recordAnswer(series,profile,task,i === 4 ? 0 : 0.8,3000,now)
      }
      for (const op of allowed) assert.ok(history.some(task => task.operation === op))
    }
    console.log(name, counts, weak / 200 + '%')
    for (const op of allowed) assert.ok(counts[op] > 0)
    if (name === 'слабое умножение' || name === 'деление') assert.ok(weak >= 10000 && weak <= 12000)
  })
}
