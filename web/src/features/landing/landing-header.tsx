import { Brand } from '../../components/brand'
import { ButtonLink } from '../../components/ui/button'
import { session } from '../auth/session'
import { container } from './section'

const links = [
  { href: '#how', label: 'Как это работает' },
  { href: '#mistakes', label: 'Разбор ошибок' },
  { href: '#pricing', label: 'Стоимость' },
]

export function LandingHeader() {
  // Вошедший пользователь открывает лендинг по /about. Входить ему не нужно,
  // поэтому вместо «Войти» и «Начать» ведём его в приложение.
  const signedIn = session.value.status === 'user'

  return (
    <header class="border-b border-grid">
      <div class={`${container} flex h-[76px] items-center justify-between gap-4`}>
        <a
          href="/"
          aria-label="amaldar, на главную"
          class="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Brand />
        </a>

        <nav aria-label="Разделы страницы" class="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              class="rounded-sm text-label text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {signedIn ? (
          <ButtonLink href="/app" class="h-11! px-5! text-label!">
            В приложение
          </ButtonLink>
        ) : (
          <div class="flex items-center gap-4 sm:gap-6">
            <a
              href="/login"
              class="rounded-sm text-label text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Войти
            </a>
            <ButtonLink href="/register" class="h-11! px-5! text-label!">
              Начать
            </ButtonLink>
          </div>
        )}
      </div>
    </header>
  )
}
