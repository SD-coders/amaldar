import { useEffect, useRef } from 'preact/hooks'
import { session } from '../auth/session'
import type { Session } from '../auth/session'
import { createCache } from './profile-sync'
import type { SkillCache } from './profile-sync'

const profiles = new WeakMap<Session, SkillCache>()

export function useSkillProfile() {
  const current = session.value
  const loading = useRef<SkillCache | null>(null)
  let cache = profiles.get(current)
  if (!cache) {
    // Первые ответы могут прийти до завершения проверки сессии.
    cache = loading.current ?? createCache()
    profiles.set(current, cache)
  }
  loading.current = current.status === 'loading' ? cache : null
  useEffect(() => {
    const load = () => { void cache.load(current, () => session.peek() === current) }
    load()
    if (current.status !== 'user') return
    window.addEventListener('online', load)
    return () => window.removeEventListener('online', load)
  }, [current, cache])
  return cache
}
