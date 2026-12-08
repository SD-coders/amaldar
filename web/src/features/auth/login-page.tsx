import { LoginForm } from './login-form'
import { PracticePreview } from './practice-preview'
import { usePageTitle } from '../../lib/use-page-title'

export function LoginPage() {
  usePageTitle('Вход — amaldar')

  return (
    <main class="min-h-dvh bg-page xl:grid xl:grid-cols-[640px_1fr]">
      <section class="flex min-h-dvh items-center justify-center px-6 py-12">
        <LoginForm />
      </section>

      {/* Декоративный пример тренировки: скрыт на узких экранах и от скринридеров */}
      <aside class="hidden xl:block" aria-hidden="true">
        <PracticePreview />
      </aside>
    </main>
  )
}
