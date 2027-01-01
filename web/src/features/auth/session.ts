import { signal } from '@preact/signals'
import { api, ApiError } from '../../lib/api'

export type User = {
  id: number
  // У старых аккаунтов, созданных по имени пользователя, адреса нет.
  email?: string
  // Поля профиля приходят, только если пользователь их заполнил.
  name?: string
  nickname?: string
  avatar?: string
}

export type Session =
  // Запрос к /api/auth/session ещё не вернулся.
  | { status: 'loading' }
  | { status: 'guest' }
  | { status: 'user'; user: User }
  // Сервер не ответил или ответил не 200 и не 401. Пользователь может быть
  // и вошедшим, поэтому перенаправлять в этом состоянии нельзя.
  | { status: 'error'; code: string }

export const session = signal<Session>({ status: 'loading' })

// Номер последнего изменения сессии. Ответ загрузки, пришедший после входа
// или выхода, устарел и не должен перезаписать новое состояние.
let version = 0

export async function loadSession(): Promise<void> {
  const started = ++version
  session.value = { status: 'loading' }

  let next: Session
  try {
    next = { status: 'user', user: await api.get<User>('/auth/session') }
  } catch (error) {
    if (error instanceof ApiError && error.code === 'authentication_required') {
      next = { status: 'guest' }
    } else {
      next = { status: 'error', code: error instanceof ApiError ? error.code : 'network_error' }
    }
  }

  if (started === version) {
    session.value = next
  }
}

export function setUser(user: User) {
  version++
  session.value = { status: 'user', user }
}

export function clearUser() {
  version++
  session.value = { status: 'guest' }
}

// Отзывает сессию на сервере. Если запрос не прошёл, cookie осталась
// действующей, поэтому локальное состояние не трогаем и бросаем ошибку дальше.
export async function logout(): Promise<void> {
  await api.post('/auth/logout')
  clearUser()
}
