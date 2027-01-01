import type { User } from '../auth/session'

// У старых аккаунтов, созданных по имени пользователя, почты нет.
export function displayName(user: Pick<User, 'name' | 'nickname' | 'email'>) {
  return user.name || user.nickname || user.email || 'Профиль'
}
