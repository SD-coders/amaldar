import { useState } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { logout, session } from '../features/auth/session'
import { cn } from '../lib/cn'
import { Brand } from './brand'

const tabs = [
  { label: 'Главная', href: '/' },
  { label: 'Таблица 10×10', href: '/table' },
  { label: 'История', href: '/history' },
]

export function AppHeader() {
  const { path } = useLocation()

  return (
    <header class="border-b border-grid bg-page">
      <div class="mx-auto flex h-16 w-full max-w-[1120px] items-center gap-10 px-4 sm:px-6 lg:px-0">
        <Brand />

        <nav aria-label="Основная навигация" class="hidden flex-1 items-center gap-1 md:flex">
          {tabs.map((tab) => {
            const active = tab.href === '/' ? path === '/' : path.startsWith(tab.href)

            return (
              <a
                key={tab.href}
                href={tab.href}
                aria-current={active ? 'page' : undefined}
                class={cn(
                  'rounded-md px-3 py-1.5 text-label transition-colors',
                  active
                    ? 'bg-subtle font-medium text-ink'
                    : 'text-ink-muted hover:bg-subtle hover:text-ink',
                )}
              >
                {tab.label}
              </a>
            )
          })}
        </nav>

        <Account />
      </div>
    </header>
  )
}

function Account() {
  const { route } = useLocation()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const current = session.value

  if (current.status === 'guest') {
    return (
      <a href="/login" class="ml-auto rounded-md px-3 py-1.5 text-label font-medium text-accent hover:bg-subtle">
        Войти
      </a>
    )
  }
  if (current.status !== 'user') {
    return null
  }

  // У старых аккаунтов, созданных по имени пользователя, почты нет.
  const label = current.user.email ?? 'Профиль'

  async function onLogout() {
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
    <div class="ml-auto flex min-w-0 items-center gap-3">
      <div class="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          class="flex size-7 shrink-0 items-center justify-center rounded-sm bg-accent text-label font-medium text-on-accent"
        >
          {label.charAt(0).toUpperCase()}
        </span>
        <span class="hidden max-w-[220px] truncate text-label text-ink sm:block" title={label}>
          {label}
        </span>
      </div>

      <p role="status" class="text-caption text-danger empty:hidden">
        {failed ? 'Не удалось выйти' : ''}
      </p>

      <button
        type="button"
        onClick={onLogout}
        disabled={pending}
        class="shrink-0 rounded-md px-3 py-1.5 text-label text-ink-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-45"
      >
        {pending ? 'Выходим…' : 'Выйти'}
      </button>
    </div>
  )
}
