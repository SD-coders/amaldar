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

function copyProfile(base: Profile): Profile {
  return { skills: new Map(base.skills), operations: new Map(base.operations) }
}

export function createCache() {
  const state = signal({ profile: emptyProfile(), ready: false })
  const pending: Answer[] = []
  let key = ''
  let base: Profile | undefined
  let synced = false
  let request: Promise<void> | undefined
  let saving: Promise<void> | undefined
  let revision = 0
  const confirmed: Answer[] = []

  function includeConfirmed() {
    if (!base) return
    for (const answer of confirmed) updateProfile(base, ...answer)
    confirmed.length = 0
  }

  function restore(history: Profile, ready: boolean, persist = false) {
    const profile = copyProfile(history)
    for (const answer of pending) updateProfile(profile, ...answer)
    if (key && (persist || pending.length)) saveProfile(key, profile)
    if (synced) pending.length = 0
    state.value = { profile, ready }
  }

  async function readLocal(id: number) {
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(storageKey + id))
      const suffix = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('')
      key = storageKey + '.' + suffix
      return readProfile(key)
    } catch {
      // Без Web Crypto оставляем отдельный профиль в памяти.
      return emptyProfile()
    }
  }

  async function sync(id: number, isCurrent: () => boolean) {
    if (!base) {
      base = await readLocal(id)
      if (!isCurrent()) return
      const hasConfirmed = confirmed.length > 0
      includeConfirmed()
      restore(base, false, hasConfirmed)
    }

    while (isCurrent()) {
      // Если запись серии пересеклась с чтением, неизвестно, какие ответы
      // уже попали в снимок. Читаем заново после завершения записи.
      if (saving) {
        await saving
        continue
      }
      const started = revision
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 10000)
      try {
        const server = await api.get<ServerProfile & { user_id: number }>('/training/profile', controller.signal)
        if (!isCurrent()) return
        if (started !== revision) continue
        if (server.user_id === id) {
          const merged = copyProfile(base)
          mergeServer(merged, server, loadSettings().exampleSeconds * 1000)
          synced = true
          restore(merged, true, true)
          return
        }
      } catch {
        // После сбоя доступна локальная тренировка, следующая загрузка повторит запрос.
        if (started !== revision) continue
      } finally {
        clearTimeout(timeout)
      }
      if (isCurrent()) restore(base, true)
      return
    }
  }

  return {
    get profile() { return state.value.profile },
    get ready() { return state.value.ready },
    load(current: Session, isCurrent: () => boolean) {
      if (current.status === 'loading' || synced) return
      if (current.status === 'user') {
        request ??= sync(current.user.id, isCurrent).finally(() => { request = undefined })
        return request
      }
      if (current.status === 'guest') key = storageKey
      // При ошибке проверки сессии владелец неизвестен. Не пишем в гостевой профиль.
      synced = true
      restore(key ? readProfile(key) : emptyProfile(), true)
    },
    save(...answer: Answer) {
      if (!synced) pending.push(answer)
      if (key) saveProfile(key, state.peek().profile)
    },
    async saveSeries(count: number, send: () => Promise<unknown>) {
      if (synced) return send()
      revision++
      const first = Math.max(0, pending.length - count)
      const post = send()
      saving = post.then(() => {
        // Подтверждённые ответы входят в локальную базу для слияния,
        // повторно поверх серверных агрегатов их применять нельзя.
        confirmed.push(...pending.splice(first, count))
        includeConfirmed()
      }, () => {}).finally(() => { saving = undefined })
      await saving
      return post
    },
  }
}

export type SkillCache = ReturnType<typeof createCache>
