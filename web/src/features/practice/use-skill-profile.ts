import { useEffect, useRef, useState } from 'preact/hooks'
import { api } from '../../lib/api'
import { session } from '../auth/session'
import type { Session } from '../auth/session'
import { loadSettings } from '../profile/settings'
import type { Example } from './example'
import { mergeServer, readProfile, saveProfile } from './skill-profile'
import type { ServerProfile } from './skill-profile'
import { emptyProfile, updateProfile } from './task-selection'
import type { Profile } from './task-selection'

const storageKey = 'amaldar.skills'

type Answer = [Example, number, number, number]

function createCache() {
  const cache = {
    profile: emptyProfile(),
    key: '',
    ready: false,
    request: undefined as Promise<void> | undefined,
    pending: [] as Answer[],
    save(...answer: Answer) {
      if (!cache.ready) cache.pending.push(answer)
      if (cache.key) saveProfile(cache.key, cache.profile)
    },
  }
  return cache
}

export type SkillCache = ReturnType<typeof createCache>
const profiles = new WeakMap<Session, SkillCache>()

// Запрос профиля может завершиться уже после нескольких ответов. Применяем
// их поверх исходной истории один раз, сохраняя порядок и время ответа.
function restore(cache: SkillCache, base: Profile) {
  cache.profile = { skills: new Map(base.skills), operations: new Map(base.operations) }
  for (const answer of cache.pending) updateProfile(cache.profile, ...answer)
  if (cache.ready) cache.pending.length = 0
  if (cache.key) saveProfile(cache.key, cache.profile)
}

async function sync(cache: SkillCache, id: number, onLocal: () => void) {
  let base = emptyProfile()
  try {
    // Разделяем кэш аккаунтов без записи логина или номера пользователя.
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(storageKey + id))
    const suffix = Array.from(new Uint8Array(hash), n => n.toString(16).padStart(2, '0')).join('')
    cache.key = storageKey + '.' + suffix
    base = readProfile(cache.key)
    restore(cache, base)
    onLocal()
  } catch {
    // Вне защищённого контекста Web Crypto может быть недоступна.
  }
  try {
    const server = await api.get<ServerProfile>('/training/profile')
    mergeServer(base, server, loadSettings().exampleSeconds * 1000)
  } catch {
    // Тренировка продолжится с локальными оценками.
  }
  cache.ready = true
  restore(cache, base)
}

export function useSkillProfile() {
  const current = session.value
  const loading = useRef<SkillCache | null>(null)
  let cache = profiles.get(current)
  if (!cache) {
    cache = loading.current ?? createCache()
    profiles.set(current, cache)
    if (current.status === 'guest' || current.status === 'error') {
      cache.key = storageKey
      cache.ready = true
      restore(cache, readProfile(storageKey))
    }
  }
  loading.current = current.status === 'loading' ? cache : null
  const [, refresh] = useState(0)
  useEffect(() => {
    if (current.status !== 'user' || cache.ready) return
    let active = true
    const notify = () => {
      if (active) refresh(n => n + 1)
    }
    cache.request ??= sync(cache, current.user.id, notify)
    void cache.request.then(notify)
    return () => { active = false }
  }, [current, cache])
  return cache
}
