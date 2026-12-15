import { buildExample, operations, skillKey } from './example.ts'
import type { Example, Operation, Skill } from './example.ts'

export type Progress = {
  attempts: number
  correct: number
  mastery: number
  lastScore: number
  lastSeenAt: number
  lastWrongAt: number | null
  avgTimeMs: number
}

export type Profile = {
  skills: Map<string, Progress>
  operations: Map<Operation, { attempts: number; mastery: number }>
}

export function emptyProfile(): Profile {
  return { skills: new Map(), operations: new Map() }
}

function pairs(operation: Operation, min: number, max: number) {
  const result: Skill[] = []
  for (let a = min; a <= max; a++) {
    const subtraction = operation === 'subtract'
    for (let b = subtraction ? 11 : a; b <= (subtraction ? 39 : max); b++) {
      result.push({ key: skillKey({ operation, a, b }), a, b })
    }
  }
  return result
}

const factors = pairs('multiply', 2, 9)
export const catalog = {
  add: pairs('add', 12, 88),
  subtract: pairs('subtract', 41, 99),
  multiply: factors,
  divide: factors,
}

export function scoreAnswer(correct: boolean, time: number, limit: number) {
  if (!correct) return 0
  if (time <= limit * 0.4) return 1
  return time <= limit * 0.7 ? 0.8 : 0.5
}

export function updateProfile(profile: Profile, example: Example, score: number, time: number, now: number) {
  const key = skillKey(example)
  const old = profile.skills.get(key)
  const attempts = (old?.attempts ?? 0) + 1
  const avg = old?.avgTimeMs ?? 0
  profile.skills.set(key, {
    attempts,
    correct: (old?.correct ?? 0) + Number(score > 0),
    mastery: 0.75 * (old?.mastery ?? 0.5) + 0.25 * score,
    lastScore: score,
    lastSeenAt: now,
    lastWrongAt: score === 0 ? now : old?.lastWrongAt ?? null,
    avgTimeMs: avg + (time - avg) / attempts,
  })
  const op = profile.operations.get(example.operation) ?? { attempts: 0, mastery: 0.5 }
  profile.operations.set(example.operation, {
    attempts: op.attempts + 1,
    mastery: (op.mastery * op.attempts + score) / (op.attempts + 1),
  })
}

const week = 7 * 86400000

export function skillWeight(skill: Progress | undefined, mean: number, now: number) {
  const attempts = skill?.attempts ?? 0
  const mastery = skill?.mastery ?? 0.5
  const effective = attempts < 3 ? (attempts * mastery + 3 * mean) / (attempts + 3) : mastery
  const freshness = skill ? Math.max(0, Math.min(1, (now - skill.lastSeenAt) / week)) : 0
  const retry = skill?.lastScore === 0 && now - skill.lastSeenAt < week
  return 0.05 + 2 * (1 - effective) ** 2 + 0.5 / (1 + attempts) + 0.3 * freshness + (retry ? 1.5 : 0)
}

function weak(progress?: Progress) {
  return progress && (progress.mastery < 0.5 || progress.lastScore === 0)
}

export function weakKeys(profile: Profile, allowed: Operation[]) {
  const keys = new Set<string>()
  for (const operation of allowed) {
    for (const { key } of catalog[operation]) {
      if (weak(profile.skills.get(key))) keys.add(key)
    }
  }
  return keys
}

// Набор фиксируется на серию, чтобы освоенный в процессе навык не опустошил очередь.
export function reviewKeys(profile: Profile, allowed: Operation[]) {
  const keys = weakKeys(profile, allowed)
  if (!keys.size || keys.size >= 5) return keys
  const candidates = allowed
    .filter(op => catalog[op].some(skill => keys.has(skill.key)))
    .flatMap(op => catalog[op])
  const mastery = (s: Skill) => profile.skills.get(s.key)?.mastery ?? 0.5
  candidates.sort((a, b) => mastery(a) - mastery(b))
  for (const skill of candidates) {
    keys.add(skill.key)
    if (keys.size >= 5) break
  }
  return keys
}

function weighted<T>(items: T[], weight: (item: T) => number, random: () => number) {
  const weights = items.map(weight)
  let point = random() * weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < items.length; i++) {
    point -= weights[i]
    if (point < 0) return items[i]
  }
  return items[items.length - 1]
}

type Retry = { example: Example; due: number }

export function createSeries(allowed: Operation[], review?: Set<string>) {
  const pool = allowed.length ? allowed : operations
  return {
    pool: pool.map(operation => ({
      operation,
      skills: review ? catalog[operation].filter(s => review.has(s.key)) : catalog[operation],
    })).filter(item => item.skills.length),
    review: !!review,
    count: 0,
    recent: [] as { key: string; operation: Operation; score: number }[],
    pending: new Map<string, Retry>(),
    retries: new Map<string, number>(),
  }
}

type Series = ReturnType<typeof createSeries>

export function recordAnswer(series: Series, profile: Profile, example: Example, score: number, time: number, now: number) {
  updateProfile(profile, example, score, time, now)
  const key = skillKey(example)
  series.count++
  series.recent.push({ key, operation: example.operation, score })
  if (series.recent.length > 10) series.recent.shift()
  const retries = series.retries.get(key) ?? 0
  if (!score && retries < 2) {
    series.pending.set(key, { example, due: series.count + (retries ? 6 : 3) })
  }
}

export function nextTask(series: Series, profile: Profile, random: () => number, now: number): Example {
  const { recent, count, pending } = series
  // При совпадении сроков сначала возвращаем более раннюю ошибку.
  const retry = [...pending.values()].sort((a, b) => a.due - b.due)[0]
  if (retry && retry.due <= count) {
    const key = skillKey(retry.example)
    pending.delete(key)
    series.retries.set(key, (series.retries.get(key) ?? 0) + 1)
    return { ...retry.example, id: count + 1 }
  }

  const blocked = new Set(recent.slice(-3).map(item => item.key))
  const available = series.pool.filter(({ skills }) =>
    skills.some(s => !blocked.has(s.key) && !pending.has(s.key)))
  // Если в коротком разборе все свободные навыки ждут второго повтора,
  // берём ближайший из них. Первый интервал и границы разбора сохраняются.
  if (!available.length) {
    const earliest = [...pending.entries()]
      .filter(([key]) => !blocked.has(key))
      .sort(([, a], [, b]) => a.due - b.due)[0]
    if (!earliest) throw new Error('Нет доступных навыков')
    const [key, item] = earliest
    pending.delete(key)
    series.retries.set(key, (series.retries.get(key) ?? 0) + 1)
    return { ...item.example, id: count + 1 }
  }

  const mean = (op: Operation) => profile.operations.get(op)?.mastery ?? 0.5
  // Удвоение веса помогает с балансом, но при большой разнице в освоенности
  // редкая операция может не выпасть вообще за короткую серию.
  const missing = available.filter(item => !recent.some(r => r.operation === item.operation))
  const pool = count >= 10 && missing.length ? missing : available
  const { operation, skills } = weighted(pool, ({ operation }) => {
    const coverage = recent.some(item => item.operation === operation) ? 1 : 2
    return coverage * (0.1 + 2 * (1 - mean(operation)) ** 2)
  }, random)

  const candidates = skills.filter(s => !blocked.has(s.key) && !pending.has(s.key))
  const correct = recent.filter(item => item.score > 0).length
  const easy = count < 3 || (recent.length === 10 && correct < 6)
  const fast = correct === 10 && recent.every(item => item.score >= 0.8)
  const progress = (s: Skill) => profile.skills.get(s.key)
  const strong = easy && !series.review
    ? candidates.filter(s => (progress(s)?.mastery ?? 0) > 0.5)
    : []
  const mistakes = candidates.filter(s => weak(progress(s)))
  // В тысячах новых сумм даже большой вес отдельной ошибки почти незаметен.
  // Сначала выделяем долю слабым навыкам, затем применяем веса внутри группы.
  let group = strong.length ? strong : candidates
  if (!strong.length && mistakes.length && mistakes.length < candidates.length) {
    const preferWeak = (series.review && count === 0) || random() < (series.review || fast ? 0.8 : 0.58)
    group = preferWeak
      ? mistakes
      : candidates.filter(s => !weak(progress(s)))
  }
  const skill = weighted(group, s => skillWeight(progress(s), mean(operation), now), random)
  return buildExample(count + 1, operation, skill, random)
}
