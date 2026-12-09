import { useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { AppHeader } from '../../components/app-header'
import { Button } from '../../components/ui/button'
import { usePageTitle } from '../../lib/use-page-title'
import { logout, session } from '../auth/session'
import { StatCard } from '../home/stat-card'
import { profileStats } from './profile-data'
import { SettingsCard } from './settings-card'

export function ProfilePage() {
  usePageTitle('Профиль — amaldar')

  const { route } = useLocation()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  const current = session.value
  const email = current.status === 'user' ? current.user.email : undefined
  // У старых аккаунтов без почты ставим первую букву слова «Профиль», как в шапке.
  const letter = (email ?? 'Профиль').charAt(0).toUpperCase()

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
          <div
            aria-hidden="true"
            class="flex size-16 shrink-0 items-center justify-center rounded-md bg-accent text-[28px] leading-9 font-medium text-on-accent"
          >
            {letter}
          </div>

          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <h1 class="text-[24px] leading-[1.29] font-medium break-words text-ink">{email ?? 'Профиль'}</h1>
            {failed && (
              <p role="alert" class="text-label text-danger">
                Не удалось выйти. Попробуйте ещё раз.
              </p>
            )}
          </div>

          <Button variant="secondary" disabled={pending} onClick={handleLogout} class="self-start sm:self-auto">
            {pending ? 'Выходим…' : 'Выйти'}
          </Button>
        </section>

        <section aria-label="Показатели" class="grid grid-cols-1 gap-4 min-[520px]:grid-cols-2 lg:grid-cols-4">
          {profileStats.map((stat) => (
            <StatCard key={stat.label} {...stat} />
          ))}
        </section>

        <SettingsCard />
      </main>
    </div>
  )
}
