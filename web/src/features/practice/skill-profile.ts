import { operations, skillKey } from './example.ts'
import type { Operation } from './example.ts'
import { catalog, emptyProfile, scoreAnswer } from './task-selection.ts'
import type { Profile, Progress } from './task-selection.ts'

const keys = new Set(Object.values(catalog).flat().map(skill => skill.key))
const validCount = (n: number) => Number.isSafeInteger(n) && n > 0
const validMastery = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1

function validProgress(p: Progress) {
  return p && validCount(p.attempts) && validMastery(p.mastery)
    && Number.isInteger(p.correct) && p.correct >= 0 && p.correct <= p.attempts
    && [0, 0.5, 0.8, 1].includes(p.lastScore) && validCount(p.lastSeenAt)
    && (p.lastWrongAt === null || (validCount(p.lastWrongAt) && p.lastWrongAt <= p.lastSeenAt))
    && Number.isFinite(p.avgTimeMs) && p.avgTimeMs >= 0 && p.avgTimeMs <= 10000
}

export function readProfile(key: string) {
  const profile = emptyProfile()
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (data?.version !== 1 || !Array.isArray(data.skills) || data.skills.length > 300) return profile
    for (const [id, progress] of data.skills) {
      if (keys.has(id) && validProgress(progress)) profile.skills.set(id, progress)
    }
    for (const [op, value] of data.operations) {
      if (operations.includes(op) && validCount(value.attempts) && validMastery(value.mastery)) {
        profile.operations.set(op, value)
      }
    }
  } catch {
    return emptyProfile()
  }
  return profile
}

export function saveProfile(key: string, profile: Profile) {
  const skills = [...profile.skills]
  if (skills.length > 300) {
    skills.sort(([, a], [, b]) => b.lastSeenAt - a.lastSeenAt || a.mastery - b.mastery)
    skills.length = 300
  }
  try {
    localStorage.setItem(key, JSON.stringify({ version: 1, skills, operations: [...profile.operations] }))
  } catch {
    // При запрете записи профиль продолжает работать в памяти.
  }
}

type Metrics = { operation: Operation; attempts: number; correct: number; average_time_ms: number }
export type ServerProfile = {
  operations: Metrics[]
  skills: (Metrics & { a: number; b: number; last_at: number; last_wrong: boolean })[]
}

export function mergeServer(profile: Profile, server: ServerProfile, limit: number) {
  // В истории есть только агрегаты. Оцениваем средний балл по точности и времени.
  const estimate = (m: Metrics) => m.correct / m.attempts * scoreAnswer(true, m.average_time_ms, limit)
  for (const op of server.operations) {
    if (op.attempts > (profile.operations.get(op.operation)?.attempts ?? 0)) {
      profile.operations.set(op.operation, { attempts: op.attempts, mastery: estimate(op) })
    }
  }
  for (const item of server.skills) {
    const key = skillKey(item)
    if (!keys.has(key)) continue
    const local = profile.skills.get(key)
    const lastSeenAt = item.last_at * 1000
    const remote = {
      attempts: item.attempts,
      correct: item.correct,
      mastery: 0.5 + (estimate(item) - 0.5) * (1 - 0.75 ** item.attempts),
      lastScore: scoreAnswer(!item.last_wrong, item.average_time_ms, limit),
      lastSeenAt,
      lastWrongAt: item.last_wrong ? lastSeenAt : local?.lastWrongAt ?? null,
      avgTimeMs: item.average_time_ms,
    }
    if (!local) {
      profile.skills.set(key, remote)
      continue
    }
    const totals = local.attempts >= remote.attempts ? local : remote
    const latest = local.lastSeenAt >= lastSeenAt ? local : remote
    profile.skills.set(key, {
      ...totals,
      lastScore: latest.lastScore,
      lastSeenAt: latest.lastSeenAt,
      lastWrongAt: latest.lastWrongAt,
    })
  }
}
