import { useLocation } from 'preact-iso'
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

        <button
          type="button"
          aria-label="Профиль: Антон"
          class="ml-auto flex items-center gap-2 rounded-md p-1 pr-3 transition-colors hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <span
            aria-hidden="true"
            class="flex size-7 items-center justify-center rounded-sm bg-accent text-label font-medium text-on-accent"
          >
            А
          </span>
          <span class="text-label text-ink">Антон</span>
        </button>
      </div>
    </header>
  )
}
