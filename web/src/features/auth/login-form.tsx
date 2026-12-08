import { Button, ButtonLink } from '../../components/ui/button'
import { Field, PasswordField } from '../../components/ui/field'
import { TextLink } from '../../components/ui/text-link'
import { AuthForm } from './auth-form'

export function LoginForm() {
  return (
    <AuthForm
      title="Вход"
      description="Войдите, чтобы сохранять ответы и видеть ошибки и время по каждой операции"
    >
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
          <ButtonLink variant="secondary" href="/practice" class="w-full">
            Тренироваться без входа
          </ButtonLink>
        </div>

        <p class="flex items-center justify-center gap-1 text-label font-medium">
          <span class="text-ink-muted">Нет аккаунта?</span>
          <TextLink href="/register">Создать</TextLink>
        </p>
      </form>
    </AuthForm>
  )
}
