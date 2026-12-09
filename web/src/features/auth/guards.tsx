import type { ComponentChildren } from 'preact'
import { Brand } from '../../components/brand'
import { Redirect } from '../../components/redirect'
import { Button, ButtonLink } from '../../components/ui/button'
import { usePageTitle } from '../../lib/use-page-title'
import { loadSession, session } from './session'

type GuardProps = {
  children: ComponentChildren
}

// Пустой фон, пока неизвестно, кто открыл страницу. Перенаправлять в этот
// момент нельзя: после перезагрузки вошедший пользователь мелькнёт на /login.
function Pending() {
  return <div class="min-h-dvh bg-page" />
}

// Страница только для вошедших. Гостя отправляет на /login.
export function RequireUser({ children }: GuardProps) {
  const current = session.value
  switch (current.status) {
    case 'loading':
      return <Pending />
    case 'error':
      return <SessionError />
    case 'guest':
      return <Redirect to="/login" />
    case 'user':
      return <>{children}</>
  }
}

// Страница только для гостей, например вход. Вошедшего отправляет в приложение.
export function RequireGuest({ children }: GuardProps) {
  const current = session.value
  switch (current.status) {
    case 'loading':
      return <Pending />
    case 'user':
      return <Redirect to="/app" />
    // При ошибке проверки сессии форму всё равно показываем: вход может
    // пройти, если сервер уже ожил.
    case 'error':
    case 'guest':
      return <>{children}</>
  }
}

function SessionError() {
  usePageTitle('Нет связи с сервером — amaldar')

  return (
    <main class="flex min-h-dvh flex-col items-center justify-center gap-12 bg-page px-6 py-12">
      <Brand />

      <div class="flex max-w-[360px] flex-col items-center gap-2 text-center">
        <h1 class="text-display font-medium text-ink">Не удалось связаться с сервером</h1>
        <p class="text-body text-ink-muted">
          Мы не смогли проверить, вошли ли вы. Проверьте интернет и попробуйте ещё раз.
        </p>
      </div>

      <div class="flex w-full max-w-[360px] flex-col gap-3">
        <Button onClick={() => loadSession()}>Повторить</Button>
        <ButtonLink variant="secondary" href="/practice">
          Тренироваться без входа
        </ButtonLink>
      </div>
    </main>
  )
}
