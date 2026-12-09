import { Brand } from '../../components/brand'
import { ButtonLink } from '../../components/ui/button'
import { usePageTitle } from '../../lib/use-page-title'

export function NotFoundPage() {
  usePageTitle('Страница не найдена — amaldar')

  return (
    <main class="flex min-h-dvh flex-col items-center justify-center gap-12 bg-page px-6 py-12">
      <Brand />

      <div class="flex max-w-[360px] flex-col items-center gap-2 text-center">
        <span class="font-mono text-math-md text-accent">404</span>
        <h1 class="text-display font-medium text-ink">Страница не найдена</h1>
        <p class="text-body text-ink-muted">Адрес мог измениться или в нём опечатка.</p>
      </div>

      <ButtonLink href="/login">Вернуться ко входу</ButtonLink>
    </main>
  )
}
