import { operations, skillKey } from './example.ts'
import type { Operation } from './example.ts'
import { catalog, emptyProfile, scoreAnswer } from './task-selection.ts'
import type { Profile, Progress } from './task-selection.ts'

export const storageKey = 'amaldar.skills'
const version = 1
const maxSkills = 300
const keys = new Set(Object.values(catalog).flat().map(skill => skill.key))

function validCount(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n > 0
}

function validMastery(n: unknown): n is number {
  return typeof n === 'number' && n >= 0 && n <= 1
}

function parseProgress(value: unknown): Progress | undefined {
  if (!value || typeof value !== 'object') return
  const { attempts, correct, mastery, lastScore, lastSeenAt, lastWrongAt, avgTimeMs } =
    value as Record<string, unknown>
  if (!validCount(attempts) || !validMastery(mastery) || !validCount(lastSeenAt)) return
  if (typeof correct !== 'number' || !Number.isInteger(correct) || correct < 0 || correct > attempts) return
  if (typeof lastScore !== 'number' || ![0, 0.5, 0.8, 1].includes(lastScore)) return
  if (lastWrongAt !== null && (!validCount(lastWrongAt) || lastWrongAt > lastSeenAt)) return
  if (typeof avgTimeMs !== 'number' || !Number.isFinite(avgTimeMs) || avgTimeMs < 0 || avgTimeMs > 10000) return
  return { attempts, correct, mastery, lastScore, lastSeenAt, lastWrongAt, avgTimeMs }
}

// Не переносим посторонние поля из хранилища или из объектов в памяти.
function parseProfile(skills: unknown, totals: unknown) {
  const profile = emptyProfile()
  if (Array.isArray(skills)) {
    for (const entry of skills) {
      if (!Array.isArray(entry) || !keys.has(entry[0])) continue
      const progress = parseProgress(entry[1])
      if (progress) profile.skills.set(entry[0], progress)
    }
  }
  if (Array.isArray(totals)) {
    for (const entry of totals) {
      if (!Array.isArray(entry) || !operations.includes(entry[0])) continue
      const { attempts, mastery } = entry[1] ?? {}
      if (validCount(attempts) && validMastery(mastery)) {
        profile.operations.set(entry[0], { attempts, mastery })
      }
    }
  }
  if (profile.skills.size > maxSkills) {
    const ranked = [...profile.skills].sort(([, a], [, b]) =>
      b.lastSeenAt - a.lastSeenAt || a.mastery - b.mastery,
    )
    profile.skills = new Map(ranked.slice(0, maxSkills))
  }
  return profile
}

export function readProfile(key: string) {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (data?.version === version) return parseProfile(data.skills, data.operations)
  } catch {
    // Браузер может запретить даже чтение localStorage.
  }
  return emptyProfile()
}

export function saveProfile(key: string, profile: Profile) {
  try {
    const clean = parseProfile([...profile.skills], [...profile.operations])
    localStorage.setItem(key, JSON.stringify({
      version,
      skills: [...clean.skills],
      operations: [...clean.operations],
    }))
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
