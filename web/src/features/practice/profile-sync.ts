import { signal } from '@preact/signals'
import { api } from '../../lib/api.ts'
import type { Session } from '../auth/session'
import { loadSettings } from '../profile/settings.ts'
import type { Example } from './example.ts'
import { mergeServer, readProfile, saveProfile, storageKey } from './skill-profile.ts'
import type { ServerProfile } from './skill-profile.ts'
import { emptyProfile, updateProfile } from './task-selection.ts'
import type { Profile } from './task-selection.ts'

type Answer = [Example, number, number, number]

export function createCache() {
  const state = signal({ profile: emptyProfile(), ready: false })
  const pending: Answer[] = []
  let key = ''
  let request: Promise<void> | undefined

  // Восстанавливаем ответы, полученные до загрузки истории, в исходном порядке.
  // Базовый профиль оставляем без них, иначе они учтутся ещё раз после запроса.
  function restore(base: Profile, ready: boolean, synced = false) {
    const profile = { skills: new Map(base.skills), operations: new Map(base.operations) }
    for (const answer of pending) updateProfile(profile, ...answer)
    if (key && (synced || pending.length)) saveProfile(key, profile)
    if (ready) pending.length = 0
    state.value = { profile, ready }
  }

  async function sync(id: number, isCurrent: () => boolean) {
    let base = emptyProfile()
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(storageKey + id))
      if (!isCurrent()) return
      const suffix = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')
      key = storageKey + '.' + suffix
      base = readProfile(key)
      restore(base, false)
    } catch {
      // Без Web Crypto оставляем отдельный профиль в памяти.
    }
    if (!isCurrent()) return

    // Зависший запрос не должен навсегда оставить разбор на экране загрузки.
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    try {
      const server = await api.get<ServerProfile & { user_id: number }>('/training/profile', controller.signal)
      if (!isCurrent()) return
      if (server.user_id === id) {
        const merged = { skills: new Map(base.skills), operations: new Map(base.operations) }
        mergeServer(merged, server, loadSettings().exampleSeconds * 1000)
        restore(merged, true, true)
        return
      }
    } catch {
      // При 401 и сбое сети продолжаем с локальными оценками.
    } finally {
      clearTimeout(timeout)
    }
    if (isCurrent()) restore(base, true)
  }

  return {
    get profile() { return state.value.profile },
    get ready() { return state.value.ready },
    load(current: Session, isCurrent: () => boolean) {
      if (current.status === 'loading' || state.peek().ready) return
      if (current.status === 'user') {
        request ??= sync(current.user.id, isCurrent)
        return request
      }
      if (current.status === 'guest') key = storageKey
      // При ошибке проверки сессии владелец неизвестен. Не пишем в гостевой профиль.
      restore(key ? readProfile(key) : emptyProfile(), true)
    },
    save(...answer: Answer) {
      if (!state.peek().ready) pending.push(answer)
      if (key) saveProfile(key, state.peek().profile)
    },
  }
}

export type SkillCache = ReturnType<typeof createCache>
