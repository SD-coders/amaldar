import { useLocation } from 'preact-iso'
import { session } from '../features/auth/session'
import { cn } from '../lib/cn'
import { Brand } from './brand'

const tabs = [
  { label: 'Главная', href: '/app' },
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
            const active = path.startsWith(tab.href)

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
  const { path } = useLocation()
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
  const active = path === '/profile'

  // Выход живёт в профиле, как в макете.
  return (
    <a
      href="/profile"
      aria-current={active ? 'page' : undefined}
      aria-label={`Профиль: ${label}`}
      class={cn(
        'ml-auto flex min-w-0 items-center gap-2 rounded-md py-1 pr-3 pl-1 transition-colors hover:bg-subtle',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        active && 'bg-subtle',
      )}
    >
      <span
        aria-hidden="true"
        class="flex size-7 shrink-0 items-center justify-center rounded-sm bg-accent text-label font-medium text-on-accent"
      >
        {label.charAt(0).toUpperCase()}
      </span>
      <span class="hidden max-w-[220px] truncate text-label text-ink sm:block" title={label}>
        {label}
      </span>
    </a>
  )
}
