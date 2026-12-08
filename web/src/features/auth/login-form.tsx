import { Brand } from '../../components/brand'
import { Button } from '../../components/ui/button'
import { Field, PasswordField } from '../../components/ui/field'
import { TextLink } from '../../components/ui/text-link'

export function LoginForm() {
  return (
    <div class="w-full max-w-[360px] space-y-12">
      <Brand />

      <div class="space-y-8">
        <header class="space-y-2">
          <h1 class="text-display font-medium text-ink">Вход</h1>
          <p class="text-body text-ink-muted">
            Войдите, чтобы сохранять ответы и видеть ошибки и время по каждой операции
          </p>
        </header>

        {/* Логики входа пока нет: отправка формы не уходит на сервер */}
        <form
          class="space-y-6"
          onSubmit={(event) => event.preventDefault()}
          aria-label="Вход в аккаунт"
        >
          <Field
            id="email"
            name="email"
            type="email"
            label="Эл. почта"
            placeholder="name@example.com"
            autoComplete="email"
            required
          />

          <PasswordField
            id="password"
            name="password"
            label="Пароль"
            placeholder="Введите пароль"
            autoComplete="current-password"
            required
            action={<TextLink href="#">Забыли пароль?</TextLink>}
          />

          <div class="space-y-3">
            <Button type="submit" class="w-full">
              Войти
            </Button>
            <Button variant="secondary" class="w-full">
              Тренироваться без входа
            </Button>
          </div>

          <p class="flex items-center justify-center gap-1 text-label font-medium">
            <span class="text-ink-muted">Нет аккаунта?</span>
            <TextLink href="#">Создать</TextLink>
          </p>
        </form>
      </div>
    </div>
  )
}
