import { useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { AppHeader } from '../../components/app-header'
import { Avatar } from '../../components/avatar'
import { Button, ButtonLink } from '../../components/ui/button'
import { usePageTitle } from '../../lib/use-page-title'
import { logout, session } from '../auth/session'
import { displayName } from './display-name'
import { ProfileStats } from './profile-stats'
import { SettingsCard } from './settings-card'

export function ProfilePage() {
  usePageTitle('Профиль — amaldar')

  const { route } = useLocation()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  const current = session.value
  const user = current.status === 'user' ? current.user : undefined
  const title = displayName(user ?? {})
  // Под именем показываем только то, чего нет в заголовке.
  const details = [
    user?.nickname && user.nickname !== title ? `@${user.nickname}` : '',
    user?.email && user.email !== title ? user.email : '',
  ].filter(Boolean)

  async function handleLogout() {
    setPending(true)
    setFailed(false)
    try {
      await logout()
      route('/login', true)
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <div class="flex min-h-dvh flex-col bg-page">
      <AppHeader />

      <main class="mx-auto flex w-full max-w-[1120px] flex-col gap-6 px-4 pt-12 pb-16 sm:px-6 lg:px-0">
        <section
          aria-label="Аккаунт"
          class="flex flex-col gap-4 rounded-lg border border-line bg-surface px-5 py-6 sm:flex-row sm:items-center sm:gap-5 sm:px-8"
        >
          <Avatar emoji={user?.avatar} name={title} size="lg" />

          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <h1 class="text-[24px] leading-[1.29] font-medium break-words text-ink">{title}</h1>
            {details.length > 0 ? (
              <p class="text-label break-words text-ink-muted">{details.join(' · ')}</p>
            ) : null}
            {failed && (
              <p role="alert" class="text-label text-danger">
                Не удалось выйти. Попробуйте ещё раз.
              </p>
            )}
          </div>

          <div class="flex flex-wrap gap-3">
            <ButtonLink variant="secondary" href="/profile/edit">
              Редактировать
            </ButtonLink>
            <Button variant="secondary" disabled={pending} onClick={handleLogout}>
              {pending ? 'Выходим…' : 'Выйти'}
            </Button>
          </div>
        </section>

        <ProfileStats />

        <SettingsCard />
      </main>
    </div>
  )
}
